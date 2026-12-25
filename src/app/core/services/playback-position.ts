import { Injectable, computed, inject, signal } from '@angular/core';
import { ProfileService } from '@services/profile';

export interface PlaybackTarget {
  mediaId: string | number;
  episodeId?: string | number;
  season?: number;
  episode?: number;
  title: string;
}

export interface PlaybackPosition extends PlaybackTarget {
  seconds: number;
  duration: number;
  updatedAt: number;
  completed: boolean;
}

export const playbackKey = (target: PlaybackTarget): string =>
  JSON.stringify([String(target.mediaId), target.episodeId == null ? null : String(target.episodeId)]);

export function parsePlaybackTime(value: string): number | null {
  const parts = value.trim().split(':');
  if (parts.length < 2 || parts.length > 3 || !parts.every(part => /^\d{1,4}$/.test(part))) return null;
  const numbers = parts.map(Number);
  if (numbers.slice(1).some(part => part > 59)) return null;
  const seconds = numbers.reduce((total, part) => total * 60 + part, 0);
  return seconds <= 86400 ? seconds : null;
}

export function formatPlaybackTime(seconds: number): string {
  const value = Math.max(0, Math.floor(seconds));
  const h = Math.floor(value / 3600);
  const m = Math.floor(value / 60) % 60;
  const s = value % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

@Injectable({ providedIn: 'root' })
export class PlaybackPositionService {
  private readonly profiles = inject(ProfileService);
  readonly profileId = computed(() => this.profiles.activeProfile()?.id ?? null);
  private readonly local = signal<Record<string, PlaybackPosition[]>>({});
  readonly positions = computed(() => {
    const id = this.profileId();
    if (!id) return [];
    return this.local()[id] ?? this.read(id);
  });

  get(target: PlaybackTarget | null | undefined): PlaybackPosition | undefined {
    return target ? this.positions().find(item => playbackKey(item) === playbackKey(target)) : undefined;
  }

  latest(mediaId: string | number): PlaybackPosition | undefined {
    return this.positions().find(item => String(item.mediaId) === String(mediaId) && !item.completed && item.seconds > 0);
  }

  save(target: PlaybackTarget, seconds: number, duration = 0, completed = false, profileId = this.profileId()): boolean {
    if (!profileId || profileId !== this.profileId() || !Number.isFinite(seconds) || seconds < 0 || seconds > 86400) return false;
    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const position: PlaybackPosition = {
      ...target, seconds: Math.floor(safeDuration ? Math.min(seconds, safeDuration) : seconds),
      duration: safeDuration, completed, updatedAt: Date.now(),
    };
    const next = [position, ...this.positions().filter(item => playbackKey(item) !== playbackKey(target))].slice(0, 200);
    this.local.update(current => ({ ...current, [profileId]: next }));
    // Synchronous write on pause/seek/pagehide, so an app shutdown does not lose the last checkpoint.
    try { localStorage.setItem(`df_playback_positions_${profileId}`, JSON.stringify(next)); return true; }
    catch { return false; }
  }

  private read(profileId: string): PlaybackPosition[] {
    try {
      const raw = JSON.parse(localStorage.getItem(`df_playback_positions_${profileId}`) ?? '[]');
      return Array.isArray(raw) ? raw.filter(item => item &&
        ['string','number'].includes(typeof item.mediaId) &&
        typeof item.title === 'string' && Number.isFinite(item.seconds) &&
        item.seconds >= 0 && item.seconds <= 86400 && Number.isFinite(item.updatedAt))
        .sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 200) : [];
    } catch { return []; }
  }
}
