import type { DfProfile } from '@services/profile';
import type { ApiMedia, EpisodeProgress } from '@models';
import type { PlaybackPosition } from '@services/playback-position';
import { PROFILE_ICON_KEYS, ProfileIconKey } from './profile-icons';

export const BACKUP_MAX_BYTES = 2_000_000;
export const BACKUP_KEYS = ['df_my_list', 'df_watch_history', 'df_episode_progress', 'df_playback_positions'] as const;
export interface ProfileBackup {
  format: 'darkflix-profile-backup';
  version: 1;
  createdAt: string;
  profiles: { profile: DfProfile; list: ApiMedia[]; history: ApiMedia[];
    episodes: Record<string, EpisodeProgress>; playback: PlaybackPosition[] }[];
  preferences: { theme: 'dark' | 'light'; language: 'es' | 'en' };
}

type Obj = Record<string, unknown>;
function obj(value: unknown): Obj {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid object');
  return value as Obj;
}
function str(value: unknown, max = 4000): string {
  if (typeof value !== 'string' || value.length > max) throw Error('Invalid text');
  return value;
}
function id(value: unknown): string | number {
  if (typeof value === 'number' && Number.isSafeInteger(value)) return value;
  if (typeof value === 'string' && value.length > 0 && value.length <= 200) return value;
  throw Error('Invalid identifier');
}
function num(value: unknown, max = 1e12): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > max) throw Error('Invalid number');
  return value;
}
function bool(value: unknown): boolean {
  if (typeof value !== 'boolean') throw Error('Invalid boolean');
  return value;
}
function date(value: unknown): string {
  const v = str(value, 40);
  if (!Number.isFinite(Date.parse(v))) throw Error('Invalid date');
  return v;
}
function array<T>(value: unknown, max: number, parse: (item: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > max) throw Error('Invalid collection');
  return value.map(parse);
}
function image(value: unknown): string {
  const path = str(value ?? '', 2000);
  if (path === '') return '';
  if (/^https:\/\//i.test(path) || /^\/(?!\/)/.test(path)) return path;
  return '';
}
function media(value: unknown): ApiMedia {
  const m = obj(value), images = obj(m['images'] ?? {});
  const out: ApiMedia = {
    _id: id(m['_id']), title: str(m['title'], 500), overview: str(m['overview'] ?? '', 12000),
    slug: str(m['slug'], 500), type: str(m['type'], 50), release_date: str(m['release_date'] ?? '', 100),
    images: {poster: image(images['poster']), backdrop: image(images['backdrop']), logo: image(images['logo'])},
  };
  for (const key of ['rating','runtime','original_title','tagline'] as const)
    if (typeof m[key] === 'string') out[key] = str(m[key], 1000);
  for (const key of ['quality','years'] as const) if (Array.isArray(m[key])) out[key] = array(m[key], 100, n => num(n));
  return out;
}
function profile(value: unknown): DfProfile {
  const p = obj(value), key = str(p['id'], 80), name = str(p['name'], 18).trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(key) || !name || ['__proto__','constructor','prototype'].includes(key)) throw Error('Invalid profile');
  const avatar = str(p['avatar'], 30) as ProfileIconKey, color = str(p['color'], 7);
  if (!PROFILE_ICON_KEYS.includes(avatar) || !/^#[0-9a-f]{6}$/i.test(color)) throw Error('Invalid avatar');
  return {id: key, name, avatar, color};
}
function episode(value: unknown): EpisodeProgress {
  const p = obj(value);
  return {showId: id(p['showId']), episodeId: id(p['episodeId']), seasonNumber: num(p['seasonNumber'], 100000),
    episodeNumber: num(p['episodeNumber'], 100000), title: str(p['title'], 500),
    progressSeconds: num(p['progressSeconds'], 86400), durationSeconds: num(p['durationSeconds'], 86400),
    watched: bool(p['watched']), lastUpdated: date(p['lastUpdated'])};
}
function position(value: unknown): PlaybackPosition {
  const p = obj(value);
  return {mediaId: id(p['mediaId']), title: str(p['title'], 500),
    ...(p['episodeId'] == null ? {} : {episodeId: id(p['episodeId'])}),
    ...(p['season'] == null ? {} : {season: num(p['season'], 100000)}),
    ...(p['episode'] == null ? {} : {episode: num(p['episode'], 100000)}),
    seconds: num(p['seconds'], 86400), duration: num(p['duration'], 86400), updatedAt: num(p['updatedAt'], 9e15),
    completed: bool(p['completed'])};
}
export function validateBackup(value: unknown): ProfileBackup {
  const data = obj(value);
  if (data['format'] !== 'darkflix-profile-backup' || data['version'] !== 1) throw Error('Unsupported backup');
  const profiles = array(data['profiles'], 4, v => {
    const p = obj(v);
    const entries = Object.values(obj(p['episodes']));
    if (entries.length > 20000) throw Error('Too many episodes');
    const episodes = Object.fromEntries(entries.map(v => {
      const e = episode(v); return [String(e.showId) + '_' + String(e.episodeId), e];
    }));
    return {profile: profile(p['profile']), list: array(p['list'], 5000, media),
      history: array(p['history'], 25, media), episodes, playback: array(p['playback'], 200, position)};
  });
  if (!profiles.length || new Set(profiles.map(p => p.profile.id)).size !== profiles.length) throw Error('Invalid profiles');
  const preferences = obj(data['preferences']);
  if (!['dark','light'].includes(String(preferences['theme'])) || !['es','en'].includes(String(preferences['language']))) throw Error('Invalid preferences');
  return {format:'darkflix-profile-backup', version:1, createdAt: date(data['createdAt']), profiles,
    preferences: {theme: preferences['theme'] as 'dark'|'light', language: preferences['language'] as 'es'|'en'}};
}
export function parseBackup(text: string): ProfileBackup {
  if (new Blob([text]).size > BACKUP_MAX_BYTES) throw Error('Backup too large');
  return validateBackup(JSON.parse(text));
}
export function captureBackup(storage: Storage, profiles: DfProfile[]): ProfileBackup {
  const get = (base: string, id: string, fallback: string) => JSON.parse(storage.getItem(base+'_'+id) ??
    (id === 'principal' ? storage.getItem(base) : null) ?? fallback);
  return validateBackup({format:'darkflix-profile-backup', version:1, createdAt:new Date().toISOString(),
    profiles: profiles.map(profile => ({profile, list:get(BACKUP_KEYS[0],profile.id,'[]'), history:get(BACKUP_KEYS[1],profile.id,'[]'),
      episodes:get(BACKUP_KEYS[2],profile.id,'{}'), playback:get(BACKUP_KEYS[3],profile.id,'[]')})),
    preferences: {theme:storage.getItem('df.theme') === 'light' ? 'light' : 'dark', language:storage.getItem('df.lang') === 'en' ? 'en' : 'es'}});
}
/** Explicit replacement only; roll back every touched key if a write fails. */
export function restoreBackup(storage: Storage, backup: ProfileBackup, previous: DfProfile[]): void {
  const safe = validateBackup(backup);
  const writes = new Map<string, string | null>();
  for (const p of previous) for (const key of BACKUP_KEYS) writes.set(key+'_'+p.id, null);
  for (const key of BACKUP_KEYS) writes.set(key, null); // avoid importing stale legacy entries
  for (const p of safe.profiles) {
    const data = [p.list,p.history,p.episodes,p.playback];
    BACKUP_KEYS.forEach((key,i) => writes.set(key+'_'+p.profile.id, JSON.stringify(data[i])));
  }
  writes.set('df_profiles', JSON.stringify(safe.profiles.map(p=>p.profile)));
  writes.set('df_active_profile_id', null);
  writes.set('df.theme',safe.preferences.theme); writes.set('df.lang',safe.preferences.language);
  const old = new Map([...writes.keys()].map(key => [key,storage.getItem(key)]));
  const apply = (key:string,value:string|null) => value === null ? storage.removeItem(key) : storage.setItem(key,value);
  try {
    // Remove obsolete data first to free space before writing.
    for (const key of writes.keys()) storage.removeItem(key);
    for (const [key,value] of writes) apply(key,value);
  } catch (error) {
    for (const key of writes.keys()) storage.removeItem(key);
    for (const [key,value] of old) apply(key,value);
    throw error;
  }
}
