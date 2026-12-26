import { captureBackup, parseBackup, restoreBackup } from './profile-backup';
import type { DfProfile } from '@services/profile';

describe('profile backups', () => {
  const profiles: DfProfile[] = [
    {id:'principal',name:'Principal',avatar:'cat',color:'#e50914'},
    {id:'profile_2',name:'Second',avatar:'robot',color:'#6366f1'},
  ];
  const example = { _id:7,title:'Test movie',slug:'test-movie',overview:'',type:'movies',release_date:'2026',
    images:{poster:'/poster.jpg',backdrop:'',logo:''},embeds:[{url:'private'}],token:'not exported' };
  beforeEach(() => localStorage.clear());

  it('round trips separate lists, history, episode positions and preferences', () => {
    localStorage.setItem('df_my_list_principal',JSON.stringify([example]));
    localStorage.setItem('df_watch_history_profile_2',JSON.stringify([example]));
    localStorage.setItem('df_episode_progress_profile_2',JSON.stringify({'show_5':{showId:'show',episodeId:5,
      seasonNumber:1,episodeNumber:5,title:'Episode',progressSeconds:75,durationSeconds:120,watched:false,lastUpdated:'2026-12-25T00:00:00.000Z'}}));
    localStorage.setItem('df_playback_positions_principal',JSON.stringify([{mediaId:7,title:'Test movie',seconds:100,duration:120,completed:false,updatedAt:1}]));
    localStorage.setItem('df.theme','light'); localStorage.setItem('df.lang','en');
    localStorage.setItem('session-token','do not export');
    const raw = JSON.stringify(captureBackup(localStorage,profiles));
    expect(raw).not.toContain('private'); expect(raw).not.toContain('not exported'); expect(raw).not.toContain('session-token');
    const snapshot = parseBackup(raw);
    expect(snapshot.profiles[1].episodes['show_5'].progressSeconds).toBe(75);
    expect(snapshot.profiles[0].playback[0].seconds).toBe(100);
    localStorage.clear();
    restoreBackup(localStorage,snapshot,[profiles[0]]);
    expect(JSON.parse(localStorage.getItem('df_profiles')!)).toEqual(profiles);
    expect(JSON.parse(localStorage.getItem('df_my_list_principal')!)[0]._id).toBe(7);
    expect(JSON.parse(localStorage.getItem('df_watch_history_profile_2')!)[0]._id).toBe(7);
    expect(localStorage.getItem('df.theme')).toBe('light');
    expect(localStorage.getItem('df.lang')).toBe('en');
  });
  it('rejects malformed and future versions before writing', () => {
    const backup = captureBackup(localStorage,profiles);
    expect(() => parseBackup(JSON.stringify({...backup,version:2}))).toThrow();
    expect(() => parseBackup(JSON.stringify({...backup,profiles:[]}))).toThrow();
    expect(() => parseBackup(JSON.stringify({...backup,profiles:[backup.profiles[0],backup.profiles[0]]}))).toThrow();
    expect(() => parseBackup(JSON.stringify({...backup,profiles:[{...backup.profiles[0],profile:{...profiles[0],id:'__proto__'}}]}))).toThrow();
    expect(() => parseBackup(' '.repeat(2_000_001))).toThrow();
    expect(localStorage.length).toBe(0);
  });
  it('preserves unrelated storage and clears stale keys on explicit restore', () => {
    const snapshot = captureBackup(localStorage,[profiles[0]]);
    localStorage.setItem('df_active_profile_id','profile_2');
    localStorage.setItem('df_episode_progress_profile_2','{}');
    localStorage.setItem('df_my_list','[]'); localStorage.setItem('unrelated','keep');
    restoreBackup(localStorage,snapshot,profiles);
    expect(localStorage.getItem('df_active_profile_id')).toBeNull();
    expect(localStorage.getItem('df_episode_progress_profile_2')).toBeNull();
    expect(localStorage.getItem('df_my_list')).toBeNull();
    expect(localStorage.getItem('unrelated')).toBe('keep');
  });
  it('rolls back if a quota error occurs while restoring', () => {
    localStorage.setItem('df_profiles',JSON.stringify(profiles));
    localStorage.setItem('df_my_list_principal',JSON.stringify([example]));
    const initial = localStorage.getItem('df_profiles');
    const snapshot = captureBackup(localStorage,[profiles[0]]);
    const original = Storage.prototype.setItem;
    let failed = false;
    const spy = vi.spyOn(Storage.prototype,'setItem').mockImplementation(function(this: Storage,key:string,value:string) {
      if (key === 'df_profiles' && !failed) { failed = true; throw new DOMException('Quota','QuotaExceededError'); }
      original.call(this,key,value);
    });
    try {
      expect(() => restoreBackup(localStorage,snapshot,profiles)).toThrow();
      expect(localStorage.getItem('df_profiles')).toBe(initial);
      expect(JSON.parse(localStorage.getItem('df_my_list_principal')!)).toEqual([example]);
    } finally { spy.mockRestore(); }
  });
});
