import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { Router } from '@angular/router';
import { MediaNavigationService } from '@services/media-navigation';
import { WpMediaService } from '@services/wp-media';
import { WatchHistoryService } from '@services/watch-history';
import { PlaybackPositionService } from '@services/playback-position';
import { HeroBannerComponent } from '@shared/components/hero-banner/hero-banner';
import { MediaSliderComponent } from '@shared/components/media-slider/media-slider';
import { ApiMedia } from '@models';
import { I18nService } from '@core/i18n/i18n.service';

@Component({
  selector: 'df-browse-home',
  template: `
    <div class="min-h-screen w-full bg-df-background pb-20 overflow-x-hidden">
      <!-- Hero Principal -->
      <df-hero-banner [featuredPost]="heroPost()" />

      <!-- Carruseles Verdaderos Segmentados -->
      <div class="relative z-20 df-container space-y-7 md:space-y-10 motion-safe:animate-df-enter">

        @if (continueWatching().length > 0) {
          <df-media-slider
            [title]="i18n.t('details.continueWatching')"
            [mediaItems]="continueWatching()"
            [loading]="false"
            (mediaSelected)="onMediaSelected($event)" />
        }

        @if (recentHistory().length > 0) {
          <df-media-slider
            [title]="i18n.t('browse.recentlyWatched')"
            [mediaItems]="recentHistory()"
            [loading]="false"
            (mediaSelected)="onMediaSelected($event)" />
        }

        <df-media-slider
          [title]="i18n.t('browse.recentMovies')"
          catalogLink="/movies"
          [mediaItems]="moviesResponse().data || []"
          [loading]="moviesResponse().loading"
          (mediaSelected)="onMediaSelected($event)" />

        <df-media-slider
          [title]="i18n.t('browse.featuredSeries')"
          catalogLink="/series"
          [mediaItems]="tvShowsResponse().data || []"
          [loading]="tvShowsResponse().loading"
          (mediaSelected)="onMediaSelected($event)" />

        <df-media-slider
          [title]="i18n.t('browse.popularAnime')"
          catalogLink="/animes"
          [mediaItems]="animesResponse().data || []"
          [loading]="animesResponse().loading"
          (mediaSelected)="onMediaSelected($event)" />

      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HeroBannerComponent, MediaSliderComponent]
})
export class BrowseHomeComponent {
  public readonly i18n = inject(I18nService);
  private wpService = inject(WpMediaService);
  private router = inject(Router);
  private navigation = inject(MediaNavigationService);
  private watchHistoryService = inject(WatchHistoryService);

  public watchHistory = this.watchHistoryService.history;
  private readonly positions = inject(PlaybackPositionService);
  readonly continueWatching = computed(() => {
    const history = this.watchHistory();
    const unique = new Set<string>();
    return this.positions.positions().filter(position => position.seconds > 0 && !position.completed)
      .flatMap(position => {
        const id = String(position.mediaId);
        if (unique.has(id)) return [];
        unique.add(id);
        const media = history.find(item => String(item._id) === id);
        return media ? [media] : [];
      });
  });
  readonly recentHistory = computed(() => {
    const resumed = new Set(this.continueWatching().map(media => String(media._id)));
    return this.watchHistory().filter(media => !resumed.has(String(media._id)));
  });

  private heroResponse = toSignal(
    this.wpService.getMediaSliders().pipe(
      map(posts => {
        if (!posts || posts.length === 0) return { data: undefined, error: false };
        const randomFeatured = posts[Math.floor(Math.random() * posts.length)];
        return { data: randomFeatured, error: false };
      }),
      catchError(() => of({ data: undefined as ApiMedia | undefined, error: true }))
    ),
    { initialValue: { data: undefined as ApiMedia | undefined, error: false } }
  );

  moviesResponse = toSignal(
    this.wpService.getMoviesList().pipe(
        map(posts => ({ data: posts, error: false, loading: false })),
        catchError(() => of({ data: null, error: true, loading: false }))
    ),
    { initialValue: { data: [], error: false, loading: true } }
  );

  tvShowsResponse = toSignal(
    this.wpService.getTvShowsList().pipe(
        map(posts => ({ data: posts, error: false, loading: false })),
        catchError(() => of({ data: null, error: true, loading: false }))
    ),
    { initialValue: { data: [], error: false, loading: true } }
  );

  animesResponse = toSignal(
    this.wpService.getAnimesList().pipe(
        map(posts => ({ data: posts, error: false, loading: false })),
        catchError(() => of({ data: null, error: true, loading: false }))
    ),
    { initialValue: { data: [], error: false, loading: true } }
  );

  heroPost = computed(() => this.heroResponse().data);

  onMediaSelected(media: ApiMedia) {
    void this.router.navigateByUrl(this.navigation.buildUrl(media), { state: { media } });
  }
}
