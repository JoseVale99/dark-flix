import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PlaybackPositionDirective } from './playback-position';
import { PlaybackPositionService } from '@services/playback-position';
import { ProfileService, DfProfile } from '@services/profile';

const target = { mediaId: 'test-movie', title: 'Test' };
@Component({
  imports: [PlaybackPositionDirective],
  template: '<iframe [dfPlaybackPosition]="target"></iframe>'
})
class TestHost { target = target; }

describe('PlaybackPositionDirective', () => {
  beforeEach(() => {
    localStorage.removeItem('df_playback_positions_test-directive');
    const profile: DfProfile = { id: 'test-directive', name: 'Test', color: '#000', avatar: 'cinema' };
    TestBed.configureTestingModule({
      imports: [TestHost],
      providers: [{ provide: ProfileService, useValue: { activeProfile: signal(profile) } }]
    });
  });

  it('restores and saves true media time without playing or loading any media', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const element = fixture.debugElement.query(By.directive(PlaybackPositionDirective));
    const directive = element.injector.get(PlaybackPositionDirective);
    const iframe = element.nativeElement as HTMLIFrameElement;
    const video = document.createElement('video');
    Object.defineProperty(video, 'readyState', { value: 1 });
    Object.defineProperty(video, 'duration', { value: 3600 });
    Object.defineProperty(iframe, 'src', { value: location.origin + '/owned-player' });
    Object.defineProperty(iframe, 'contentDocument', { value: { querySelector: () => video } });
    const positions = TestBed.inject(PlaybackPositionService);
    positions.save(target, 90, 3600);
    directive.attach();
    expect(video.currentTime).toBe(90);
    video.currentTime = 183;
    video.dispatchEvent(new Event('pause'));
    expect(positions.get(target)?.seconds).toBe(183);
    fixture.destroy();
  });

  it('does not read the content or fabricate progress for a cross-origin iframe', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const element = fixture.debugElement.query(By.directive(PlaybackPositionDirective));
    const iframe = element.nativeElement as HTMLIFrameElement;
    let reads = 0;
    Object.defineProperty(iframe, 'src', { value: 'https://external.example/player' });
    Object.defineProperty(iframe, 'contentDocument', { get: () => { reads++; return null; } });
    element.injector.get(PlaybackPositionDirective).attach();
    expect(reads).toBe(0);
    expect(TestBed.inject(PlaybackPositionService).get(target)).toBeUndefined();
    fixture.destroy();
  });
});
