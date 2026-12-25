import { ChangeDetectionStrategy, Component, input, inject, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiMedia } from '@models';
import { responsiveArtwork } from '@shared/pipes/wp-image';
import { MediaUrlPipe } from '@shared/pipes/media-url.pipe';
import { I18nService } from '@core/i18n/i18n.service';
import { youtubeTrailerId } from '@shared/utils/trailer';

@Component({
  selector: 'df-hero-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MediaUrlPipe],
  template: `
    <section class="relative isolate flex min-h-[58svh] md:min-h-[64svh] w-full items-end md:items-center overflow-hidden">
      @if (artwork(); as art) {
        <img [src]="art.src" [attr.srcset]="art.srcset" [attr.sizes]="art.srcset ? '100vw' : null"
             alt="" fetchpriority="high" loading="eager" decoding="async"
             (error)="onArtworkError(art.src)"
             class="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-[center_28%] md:object-[center_22%]"
             [class.md:max-w-[1000px]]="!art.srcset" />
      }
      <div class="absolute inset-0 -z-10 bg-linear-to-t from-df-background via-df-background/60 to-df-background/10 md:bg-linear-to-r md:from-df-background md:via-df-background/55 md:to-transparent pointer-events-none"></div>
      <div class="absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-df-background to-transparent pointer-events-none"></div>
      <div class="relative df-shell pt-28 pb-12 md:py-20">
        <div class="max-w-2xl motion-safe:animate-df-enter">
          <span class="inline-flex items-center gap-2 rounded-full border border-df-ink/15 bg-df-background/70 px-3 py-1 text-xs font-semibold text-df-ink/90">
            <span class="size-2 bg-df-accent rounded-full"></span>{{ i18n.t('hero.topHit') }}
          </span>
          <h1 class="mt-4 text-4xl md:text-6xl lg:text-7xl font-extrabold leading-[1.04] tracking-tight text-df-ink text-balance"
              [innerHTML]="featuredPost()?.title || i18n.t('hero.worldExclusive')"></h1>
          @if (featuredPost(); as post) {
            <div class="mt-4 flex flex-wrap items-center gap-3 text-sm text-df-ink/75 font-medium">
              @if (post.release_date) { <span>{{ post.release_date.slice(0,4) }}</span> }
              @if (post.rating && +post.rating > 0) { <span class="rounded-md bg-df-ink/10 px-2 py-0.5 text-amber-300">★ {{ post.rating }}</span> }
              @if (post.runtime && +post.runtime > 0) { <span>{{ +post.runtime }} min</span> }
            </div>
          }
          <p class="mt-4 max-w-lg text-sm md:text-base leading-relaxed text-df-ink/80 line-clamp-3 md:line-clamp-4">
            {{ featuredPost()?.overview || i18n.t('hero.noSynopsis') }}
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            @if (featuredPost(); as post) {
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
    </section>
  `,
})
export class HeroBannerComponent {
  readonly i18n = inject(I18nService);
  featuredPost = input<ApiMedia | undefined>();
  private readonly failedSources = signal<ReadonlySet<string>>(new Set());
  readonly hasTrailer = computed(() => !!youtubeTrailerId(this.featuredPost()?.trailer));
  readonly artwork = computed(() => responsiveArtwork(this.featuredPost(), this.failedSources()));

  onArtworkError(source: string): void {
    this.failedSources.update(previous => new Set([...previous, source]));
  }
}
