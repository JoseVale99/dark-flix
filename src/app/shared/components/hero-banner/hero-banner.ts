import { ChangeDetectionStrategy, Component, input, inject, computed, signal, effect, DOCUMENT, ElementRef, afterNextRender, DestroyRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiMedia } from '@models';
import { responsiveArtwork } from '@shared/pipes/wp-image';
import { MediaUrlPipe } from '@shared/pipes/media-url.pipe';
import { I18nService } from '@core/i18n/i18n.service';
import { youtubeTrailerId } from '@shared/utils/trailer';

@Component({
  selector: 'df-hero-banner',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MediaUrlPipe],
  template: `
    <section class="relative isolate w-full overflow-hidden" role="region" [attr.aria-label]="i18n.t('hero.carousel')"
      (pointerenter)="hovered.set(true)" (pointerleave)="hovered.set(false)"
      (focusin)="focused.set(true)" (focusout)="onFocusOut($event)"
      (keydown.arrowleft)="move(-1, true)" (keydown.arrowright)="move(1, true)"
      (touchstart)="onTouchStart($event)" (touchend)="onTouchEnd($event)">
      <div class="df-hero-stage relative isolate flex min-h-[66svh] md:min-h-[clamp(31rem,66svh,44rem)] w-full items-end md:items-center overflow-hidden bg-df-background text-df-ink">
      @for (slide of [activePost()]; track slide?._id) {
      @if (artwork(); as art) {
        <img [src]="art.src" [attr.srcset]="art.srcset" [attr.sizes]="art.srcset ? '(min-width: 768px) 84vw, 100vw' : null"
             alt="" [attr.fetchpriority]="index() === 0 ? 'high' : 'auto'" loading="eager" decoding="async"
             (error)="onArtworkError(art.src)"
             class="df-hero-artwork absolute top-0 right-0 -z-20 h-[78%] md:h-full w-full md:w-[84%] object-cover object-[center_28%] md:object-[center_22%] motion-safe:animate-df-hero-in"
             [class.md:max-w-[1000px]]="!art.srcset" />
      }
      <div class="absolute inset-0 -z-10 df-hero-scrim pointer-events-none"></div>
      <div class="relative df-shell pt-[clamp(13rem,62vw,23rem)] pb-24 md:pt-16 md:pb-24" [attr.aria-live]="paused() ? 'polite' : 'off'">
        <div class="df-hero-copy max-w-2xl motion-safe:animate-df-enter">
          <span class="inline-flex items-center gap-2 rounded-full border border-df-ink/15 bg-df-background/70 px-3 py-1 text-xs font-semibold text-df-ink/90">
            <span class="size-2 bg-df-accent rounded-full"></span>{{ i18n.t('hero.topHit') }}
          </span>
          <h1 class="mt-4 text-4xl md:text-6xl lg:text-7xl font-extrabold leading-[1.04] tracking-tight text-df-ink text-balance"
              [innerHTML]="activePost()?.title || i18n.t('hero.worldExclusive')"></h1>
          @if (activePost(); as post) {
            <div class="mt-4 flex flex-wrap items-center gap-3 text-sm text-df-ink/75 font-medium">
              @if (post.release_date) { <span>{{ post.release_date.slice(0,4) }}</span> }
              @if (post.rating && +post.rating > 0) { <span class="rounded-md bg-df-surface/85 border border-df-border px-2 py-0.5 text-df-rating">★ {{ post.rating }}</span> }
              @if (post.runtime && +post.runtime > 0) { <span>{{ +post.runtime }} min</span> }
            </div>
          }
          <p class="mt-4 max-w-lg text-sm md:text-base leading-relaxed text-df-ink/80 line-clamp-3 md:line-clamp-4">
            {{ activePost()?.overview || i18n.t('hero.noSynopsis') }}
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            @if (activePost(); as post) {
              <a [routerLink]="post | mediaUrl" [state]="{ media: post }"
                 class="inline-flex items-center gap-2 rounded-lg bg-df-accent hover:bg-df-accent-hover px-5 py-3 text-sm font-bold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-df-ink">
                <svg viewBox="0 0 24 24" fill="currentColor" class="size-5" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
                {{ i18n.t('hero.play') }}
              </a>
              <a [routerLink]="post | mediaUrl" [state]="{ media: post }"
                 class="inline-flex items-center gap-2 rounded-lg border border-df-ink/20 bg-df-surface/80 hover:bg-df-overlay px-5 py-3 text-sm font-semibold text-df-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-df-ink">
                {{ i18n.t('hero.moreInfo') }}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="size-4" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
              </a>
              @if (hasTrailer()) {
                <a [routerLink]="post | mediaUrl" [queryParams]="{ preview: 'trailer' }" [state]="{ media: post }"
                   class="inline-flex items-center gap-2 rounded-lg border border-df-ink/20 bg-df-surface/80 hover:bg-df-overlay px-5 py-3 text-sm font-semibold text-df-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-df-ink">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="size-4" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></svg>
                  {{ i18n.t('hero.trailer') }}
                </a>
              }
            } @else {
              <a routerLink="/movies" class="rounded-lg bg-df-accent hover:bg-df-accent-hover px-5 py-3 text-sm font-bold text-white">{{ i18n.t('nav.movies') }}</a>
            }
          </div>
        </div>
      </div>
      }
      @if (slides().length > 1) {
        <div class="absolute inset-x-0 bottom-8 md:bottom-10 z-20 df-shell flex items-center justify-between gap-4">
          <div class="flex items-center gap-1 sm:gap-2">
            @for (post of slides(); track post._id; let i = $index) {
              <button type="button" (click)="select(i, true)" [attr.aria-label]="i18n.t('hero.slide', {index:i+1, title:post.title})"
                [attr.aria-current]="index() === i ? 'true' : null"
                class="group flex h-9 items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-df-ink">
                <span class="h-1.5 rounded-full transition-all duration-300" [class]="index() === i ? 'w-5 sm:w-9 bg-df-accent' : 'w-2 sm:w-4 bg-df-ink/35 group-hover:bg-df-ink/70'"></span>
              </button>
            }
          </div>
          <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span class="hidden sm:block font-medium tabular-nums text-df-muted text-xs mr-1">{{ index()+1 }} / {{ slides().length }}</span>
            <button type="button" (click)="paused.update(value => !value)" [attr.aria-label]="i18n.t(paused() ? 'hero.resume' : 'hero.pause')" class="size-9 rounded-full border border-df-border bg-df-surface/85 text-df-ink hover:bg-df-overlay flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-df-ink">
              <svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
                @if (paused()) { <path d="M8 5v14l11-7z"/> } @else { <path d="M8 5h3v14H8zm5 0h3v14h-3z"/> }
              </svg>
            </button>
            <button type="button" (click)="move(-1, true)" [attr.aria-label]="i18n.t('slider.previous')" class="size-9 sm:size-10 rounded-full border border-df-border bg-df-surface/85 text-df-ink hover:bg-df-overlay flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-df-ink">
              <svg viewBox="0 0 24 24" class="size-5" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>
            </button>
            <button type="button" (click)="move(1, true)" [attr.aria-label]="i18n.t('slider.next')" class="size-9 sm:size-10 rounded-full border border-df-border bg-df-surface/85 text-df-ink hover:bg-df-overlay flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-df-ink">
              <svg viewBox="0 0 24 24" class="size-5" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>
            </button>
          </div>
        </div>
      }
      </div>
      <div aria-hidden="true" class="absolute inset-x-0 bottom-0 z-10 h-8 md:h-10 bg-linear-to-t from-df-background via-df-background/35 to-transparent pointer-events-none"></div>
    </section>
  `,
})
export class HeroBannerComponent {
  readonly i18n = inject(I18nService);
  featuredPost = input<ApiMedia | undefined>();
  featuredPosts = input<readonly ApiMedia[]>([]);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly selected = signal(0);
  readonly hovered = signal(false);
  readonly focused = signal(false);
  readonly paused = signal(false);
  readonly visible = signal(false);
  readonly slides = computed(() => {
    const posts = this.featuredPosts();
    const single = this.featuredPost();
    return posts.length ? posts.slice(0, 8) : single ? [single] : [];
  });
  readonly index = computed(() => this.selected() % Math.max(1, this.slides().length));
  readonly activePost = computed<ApiMedia | undefined>(() => this.slides()[this.index()]);
  private touchStart: {x: number; y: number} | null = null;
  private readonly failedSources = signal<ReadonlySet<string>>(new Set());
  readonly hasTrailer = computed(() => !!youtubeTrailerId(this.activePost()?.trailer));
  readonly artwork = computed(() => responsiveArtwork(this.activePost(), this.failedSources()));

  constructor() {
    afterNextRender(() => {
      const win = this.document.defaultView;
      if (!win) return;
      if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) this.paused.set(true);
      if (typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(([entry]) => this.visible.set(entry?.isIntersecting ?? false), {threshold: 0.25});
      observer.observe(this.host.nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
    effect(onCleanup => {
      this.index();
      if (this.slides().length < 2 || this.paused() || this.hovered() || this.focused() || !this.visible()) return;
      const timer = setInterval(() => {
        if (!this.document.hidden) this.move(1);
      }, 9000);
      onCleanup(() => clearInterval(timer));
    });
  }

  select(index: number, manual = false): void {
    const count = this.slides().length;
    if (!count) return;
    this.selected.set(((index % count) + count) % count);
    if (manual) this.paused.set(true);
  }

  move(delta: number, manual = false): void {
    this.select(this.index() + delta, manual);
  }

  onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.focused.set(false);
  }

  onTouchStart(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    this.touchStart = touch ? {x: touch.clientX, y: touch.clientY} : null;
  }

  onTouchEnd(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    const start = this.touchStart;
    this.touchStart = null;
    if (!start || !touch) return;
    const delta = touch.clientX - start.x;
    if (Math.abs(delta) > 60 && Math.abs(delta) > Math.abs(touch.clientY - start.y) * 1.5) {
      this.move(delta < 0 ? 1 : -1, true);
    }
  }

  onArtworkError(source: string): void {
    this.failedSources.update(previous => new Set([...previous, source]));
  }
}
