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
  it('clears connection if Drive returns an unauthorized response', async () => {
    const service = TestBed.inject(DriveBackupService);
    await service.prepare(); await service.connect();
    mockFetch.mockResolvedValueOnce(new Response('',{status:401}));
    await expect(service.list()).rejects.toThrow();
    expect(service.connected()).toBe(false);
  });
});
