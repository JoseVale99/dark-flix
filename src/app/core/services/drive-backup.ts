import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { BACKUP_MAX_BYTES, parseBackup, ProfileBackup } from '@core/models/profile-backup';

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const NAME = 'darkflix-profile-backup.json';
interface TokenResponse { access_token?: string; expires_in?: number; error?: string; scope?: string }
interface OAuth { initTokenClient(config: {
  client_id: string; scope: string; include_granted_scopes: boolean;
  callback: (response: TokenResponse) => void; error_callback: () => void;
}): { requestAccessToken(config: { prompt: string }): void } }
export interface DriveBackupFile { id: string; createdTime: string; size?: string }

@Injectable({ providedIn: 'root' })
export class DriveBackupService {
  private readonly document = inject(DOCUMENT);
  private token: string | null = null;
  private expires = 0;
  private readonly listedIds = new Set<string>();
  private clientId = '';
  private oauth?: OAuth;
  private preparation?: Promise<void>;
  readonly available = signal(false);
  readonly connected = signal(false);

  prepare(): Promise<void> {
    return this.preparation ??= this.load().catch(() => { this.available.set(false); this.preparation = undefined; });
  }

  private async load(): Promise<void> {
    const response = await fetch('/drive-backup-config.json', {cache:'no-store'});
    if (!response.ok) return;
    const config = await response.json();
    if (typeof config.clientId !== 'string' || !/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(config.clientId)) return;
    this.clientId = config.clientId;
    const read = () => (this.document.defaultView as unknown as {google?: {accounts?: {oauth2?: OAuth}}})
      ?.google?.accounts?.oauth2;
    this.oauth = read();
    if (!this.oauth) {
      await new Promise<void>((resolve,reject) => {
        const script = this.document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => { script.remove(); reject(Error('Google unavailable')); };
        this.document.head.append(script);
      });
      this.oauth = read();
    }
    this.available.set(!!this.oauth);
  }

  connect(): Promise<void> {
    if (!this.oauth || !this.clientId) return Promise.reject(Error('Google unavailable'));
    this.disconnect();
    return new Promise((resolve,reject) => {
      const client = this.oauth!.initTokenClient({
        client_id:this.clientId, scope:SCOPE, include_granted_scopes:false,
        callback: r => {
          if (r.error || !r.access_token || !r.scope?.split(' ').includes(SCOPE)) {
            reject(Error('Access declined')); return;
          }
          this.token = r.access_token;
          this.expires = Date.now()+Math.max(0,Number(r.expires_in ?? 0)-30)*1000;
          this.connected.set(true); resolve();
        },
        error_callback: () => reject(Error('Google sign-in closed')),
      });
      client.requestAccessToken({prompt:'select_account'});
    });
  }

  disconnect(): void {
    this.token = null; this.expires = 0; this.listedIds.clear(); this.connected.set(false);
  }
  private async request(url: string, init: RequestInit = {}): Promise<Response> {
    if (!this.token || Date.now() >= this.expires) { this.disconnect(); throw Error('Reconnect Google Drive'); }
    const headers = new Headers(init.headers);
    headers.set('Authorization','Bearer '+this.token);
    const response = await fetch(url,{...init, headers, signal:AbortSignal.timeout(20000)});
    if (response.status === 401) this.disconnect();
    if (!response.ok) throw Error('Drive request failed');
    return response;
  }
  async list(): Promise<DriveBackupFile[]> {
    const sessionToken = this.token;
    this.listedIds.clear();
    const params = new URLSearchParams({spaces:'appDataFolder', q:"name = '"+NAME+"' and trashed = false",
      fields:'nextPageToken,files(id,createdTime,size)', orderBy:'createdTime desc', pageSize:'100'});
    const files: DriveBackupFile[] = [];
    const pageTokens = new Set<string>();
    do {
      const result = await (await this.request(API+'?'+params)).json();
      if (this.token !== sessionToken) throw Error('Google account changed');
      if (Array.isArray(result.files)) files.push(...result.files.filter((f: DriveBackupFile) =>
        typeof f?.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(f.id) &&
        Number.isFinite(Date.parse(f.createdTime))));
      if (typeof result.nextPageToken !== 'string' || !result.nextPageToken) break;
      if (pageTokens.has(result.nextPageToken)) throw Error('Invalid Drive pagination');
      pageTokens.add(result.nextPageToken);
      params.set('pageToken',result.nextPageToken);
    } while (true);
    for (const file of files) this.listedIds.add(file.id);
    return files;
  }
  async remove(file: DriveBackupFile): Promise<void> {
    // Only delete a backup listed for the currently connected account.
    if (!this.listedIds.has(file.id)) throw Error('Backup not listed');
    await this.request(API+'/'+encodeURIComponent(file.id),{method:'DELETE'});
    this.listedIds.delete(file.id);
  }
  async save(json: string): Promise<void> {
    parseBackup(json);
    const boundary = 'df_'+crypto.randomUUID();
    const body = '--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+
      JSON.stringify({name:NAME,parents:['appDataFolder']})+'\r\n--'+boundary+
      '\r\nContent-Type: application/json\r\n\r\n'+json+'\r\n--'+boundary+'--';
    // Immutable snapshots prevent silent overwrites from a second device.
    await this.request(UPLOAD+'?uploadType=multipart&fields=id',{method:'POST',
      headers:{'Content-Type':'multipart/related; boundary='+boundary}, body});
  }
  async read(file: DriveBackupFile): Promise<ProfileBackup> {
    if (!/^[a-zA-Z0-9_-]+$/.test(file.id) || Number(file.size) > BACKUP_MAX_BYTES) throw Error('Invalid backup');
    const response = await this.request(API+'/'+encodeURIComponent(file.id)+'?alt=media');
    return parseBackup(await response.text());
  }
}
