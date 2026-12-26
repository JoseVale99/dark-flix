import { TestBed } from '@angular/core/testing';
import { DriveBackupService } from './drive-backup';
import { captureBackup } from '@core/models/profile-backup';

describe('DriveBackupService', () => {
  const scope = 'https://www.googleapis.com/auth/drive.appdata';
  const clientId = 'test-client.apps.googleusercontent.com';
  let tokenConfig: {callback: (r: unknown)=>void; error_callback: ()=>void; scope:string; include_granted_scopes:boolean};
  const mockFetch = vi.fn();
  beforeEach(() => {
    TestBed.configureTestingModule({});
    vi.stubGlobal('fetch',mockFetch);
    mockFetch.mockReset();
    vi.stubGlobal('google',{accounts:{oauth2:{initTokenClient: (config: typeof tokenConfig) => {
      tokenConfig = config;
      return {requestAccessToken: () => config.callback({access_token:'test-only-token',expires_in:3600,scope})};
    }}}});
    mockFetch.mockResolvedValueOnce(Response.json({clientId}));
  });
  afterEach(() => { vi.unstubAllGlobals(); });
  it('uses only appDataFolder and immutable upload, with bearer kept off storage', async () => {
    const service = TestBed.inject(DriveBackupService);
    await service.prepare(); expect(service.available()).toBe(true);
    await service.connect(); expect(service.connected()).toBe(true);
    expect(tokenConfig.scope).toBe(scope);
    expect(tokenConfig.include_granted_scopes).toBe(false);
    mockFetch.mockResolvedValueOnce(Response.json({files:[{id:'abc',createdTime:'2026-12-25T00:00:00Z'}]}));
    expect(await service.list()).toHaveLength(1);
    const [url,options] = mockFetch.mock.calls[1];
    expect(new URL(url).searchParams.get('spaces')).toBe('appDataFolder');
    expect(options.headers.get('Authorization')).toBe('Bearer test-only-token');
    const snapshot = captureBackup(localStorage,[{id:'principal',name:'Principal',avatar:'cat',color:'#e50914'}]);
    mockFetch.mockResolvedValueOnce(Response.json({id:'new'}));
    await service.save(JSON.stringify(snapshot));
    const [upload,request] = mockFetch.mock.calls[2];
    expect(new URL(upload).searchParams.get('uploadType')).toBe('multipart');
    expect(request.method).toBe('POST');
    expect(request.body).toContain('"parents":["appDataFolder"]');
    expect(request.body).not.toContain('test-only-token');
    service.disconnect(); expect(service.connected()).toBe(false);
    await expect(service.list()).rejects.toThrow();
  });
  it('lists every page and deletes only a selected backup from the current account', async () => {
    const service = TestBed.inject(DriveBackupService);
    await service.prepare(); await service.connect();
    const first = {id:'first',createdTime:'2026-12-25T00:00:00Z'};
    const second = {id:'second',createdTime:'2026-12-24T00:00:00Z'};
    mockFetch.mockResolvedValueOnce(Response.json({files:[first],nextPageToken:'next'}));
    mockFetch.mockResolvedValueOnce(Response.json({files:[second]}));
    expect(await service.list()).toEqual([first,second]);
    expect(new URL(mockFetch.mock.calls[2][0]).searchParams.get('pageToken')).toBe('next');
    await expect(service.remove({...first,id:'other'})).rejects.toThrow('Backup not listed');
    expect(mockFetch).toHaveBeenCalledTimes(3);
    mockFetch.mockResolvedValueOnce(new Response(null,{status:204}));
    await service.remove(second);
    expect(mockFetch.mock.calls[3][0]).toBe('https://www.googleapis.com/drive/v3/files/second');
    expect(mockFetch.mock.calls[3][1].method).toBe('DELETE');
    await expect(service.remove(second)).rejects.toThrow();
    await service.connect();
    await expect(service.remove(first)).rejects.toThrow('Backup not listed');
    expect(mockFetch).toHaveBeenCalledTimes(4);
  });
  it('does not forget a backup after a failed delete', async () => {
    const service = TestBed.inject(DriveBackupService);
    await service.prepare(); await service.connect();
    const file = {id:'abc',createdTime:'2026-12-25T00:00:00Z'};
    mockFetch.mockResolvedValueOnce(Response.json({files:[file]}));
    await service.list();
    mockFetch.mockResolvedValueOnce(new Response('',{status:503}));
    await expect(service.remove(file)).rejects.toThrow();
    mockFetch.mockResolvedValueOnce(new Response(null,{status:204}));
    await service.remove(file);
    expect(mockFetch.mock.calls[3][1].method).toBe('DELETE');
  });
  it('clears connection if Drive returns an unauthorized response', async () => {
    const service = TestBed.inject(DriveBackupService);
    await service.prepare(); await service.connect();
    mockFetch.mockResolvedValueOnce(new Response('',{status:401}));
    await expect(service.list()).rejects.toThrow();
    expect(service.connected()).toBe(false);
  });
});
