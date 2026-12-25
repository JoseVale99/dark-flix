import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ProfileService, DfProfile } from '@services/profile';
import { formatPlaybackTime, parsePlaybackTime, PlaybackPositionService } from './playback-position';

describe('PlaybackPositionService', () => {
  const profile = (id: string): DfProfile => ({ id, name: id, color: '#000', avatar: 'cinema' });
  const film = { mediaId: 'movie-1', title: 'Example movie' };
  const episode = { mediaId: 'show-1', episodeId: 'ep-2', season: 2, episode: 3, title: 'Episode' };
  let active = signal<DfProfile | null>(profile('test-a'));
  beforeEach(() => {
    for (const id of ['test-a','test-b']) localStorage.removeItem(`df_playback_positions_${id}`);
    active = signal<DfProfile | null>(profile('test-a'));
    TestBed.configureTestingModule({ providers: [{ provide: ProfileService, useValue: { activeProfile: active } }] });
  });

  it('stores the actual point and season/episode separately', () => {
    const service = TestBed.inject(PlaybackPositionService);
    expect(service.save(film, 2450)).toBe(true);
    expect(service.save(episode, 182, 1200)).toBe(true);
    expect(service.get(film)?.seconds).toBe(2450);
    expect(service.get(episode)?.season).toBe(2);
    expect(service.latest('show-1')?.episode).toBe(3);
    expect(JSON.parse(localStorage.getItem('df_playback_positions_test-a')!)).toHaveLength(2);
  });

  it('restores a saved position, separates profiles, and rejects a stale profile write', () => {
    localStorage.setItem('df_playback_positions_test-a', JSON.stringify([{ ...film, seconds: 125, duration: 0, updatedAt: 1, completed: false }]));
    const service = TestBed.inject(PlaybackPositionService);
    expect(service.get(film)?.seconds).toBe(125);
    active.set(profile('test-b'));
    expect(service.get(film)).toBeUndefined();
    expect(service.save(film, 10, 0, false, 'test-a')).toBe(false);
    service.save(film, 30);
    active.set(profile('test-a'));
    expect(service.get(film)?.seconds).toBe(125);
  });

  it('does not report completed playback as resumable', () => {
    const service = TestBed.inject(PlaybackPositionService);
    service.save(film, 120, 100, true);
    expect(service.get(film)?.seconds).toBe(100);
    expect(service.latest(film.mediaId)).toBeUndefined();
    expect(service.save(film, -1)).toBe(false);
    expect(service.save(film, NaN)).toBe(false);
  });

  it('accepts real timestamps rather than elapsed page time', () => {
    expect(parsePlaybackTime('42:15')).toBe(2535);
    expect(parsePlaybackTime('1:02:03')).toBe(3723);
    expect(formatPlaybackTime(3723)).toBe('1:02:03');
    expect(parsePlaybackTime('1:62')).toBeNull();
    expect(parsePlaybackTime('abc')).toBeNull();
  });
});
