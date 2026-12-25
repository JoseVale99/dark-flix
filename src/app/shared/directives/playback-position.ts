import { Directive, ElementRef, HostListener, inject, input, OnDestroy } from '@angular/core';
import { PlaybackPositionService, PlaybackTarget } from '@services/playback-position';

/**
 * Tracks actual HTMLMediaElement time only in an app-owned, same-origin frame.
 * Third-party iframes are opaque unless their provider supplies a documented API.
 */
@Directive({ selector: 'iframe[dfPlaybackPosition]' })
export class PlaybackPositionDirective implements OnDestroy {
  readonly dfPlaybackPosition = input<PlaybackTarget | null>(null);
  private readonly frame = inject(ElementRef<HTMLIFrameElement>);
  private readonly positions = inject(PlaybackPositionService);
  private detach?: () => void;

  @HostListener('load')
  attach(): void {
    this.detach?.();
    this.detach = undefined;
    const target = this.dfPlaybackPosition();
    const profileId = this.positions.profileId();
    if (!target || !profileId) return;
    const iframe = this.frame.nativeElement;
    let video: HTMLVideoElement | null;
    try {
      if (new URL(iframe.src, location.href).origin !== location.origin) return;
      video = iframe.contentDocument?.querySelector('video') ?? null;
    } catch { return; }
    if (!video) return;

    let lastSaved = -Infinity;
    let restored = false;
    let hasPosition = false;
    const record = this.positions.get(target);
    const restore = () => {
      if (restored || video!.readyState < 1) return;
      restored = true;
      if (record && !record.completed && record.seconds > 0 && Number.isFinite(video!.duration) && record.seconds < video!.duration) {
        video!.currentTime = record.seconds;
        hasPosition = true;
      }
    };
    const save = (force = false) => {
      if (!restored || !Number.isFinite(video!.currentTime) || (!hasPosition && video!.currentTime === 0)) return;
      hasPosition = true;
      if (!force && Date.now() - lastSaved < 5000) return;
      lastSaved = Date.now();
      this.positions.save(target, video!.currentTime, video!.duration, video!.ended, profileId);
    };
    const tick = () => save();
    const flush = () => save(true);
    video.addEventListener('loadedmetadata', restore);
    video.addEventListener('timeupdate', tick);
    for (const event of ['pause', 'seeked', 'ended']) video.addEventListener(event, flush);
    window.addEventListener('pagehide', flush);
    restore();
    this.detach = () => {
      flush();
      video!.removeEventListener('loadedmetadata', restore);
      video!.removeEventListener('timeupdate', tick);
      for (const event of ['pause', 'seeked', 'ended']) video!.removeEventListener(event, flush);
      window.removeEventListener('pagehide', flush);
    };
  }

  ngOnDestroy(): void { this.detach?.(); }
}
