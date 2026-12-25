import { Component, ChangeDetectionStrategy, inject, input, computed, signal, effect, ViewChild, untracked, afterNextRender, Injector } from '@angular/core';
import { Title, Meta, DomSanitizer } from '@angular/platform-browser';
import { WpMediaService } from '@services/wp-media';
import { MyListService } from '@services/my-list';
import { WatchHistoryService } from '@services/watch-history';
import { EpisodeProgressService } from '@services/episode-progress';
import { LamovieService } from '@api/lamovie';
import { ApiMedia, ApiEpisode, ApiEmbed } from '@models';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, switchMap, combineLatest, filter, concat, delay, distinctUntilChanged, take, debounceTime } from 'rxjs';
import { WpImagePipe, responsiveArtwork } from '@shared/pipes/wp-image';
import { BadgeComponent } from '@shared/components/badge/badge';
import { PosterPlaceholderComponent } from '@shared/components/poster-placeholder/poster-placeholder';
import { Location } from '@angular/common';
import { SafePipe } from '@shared/pipes/safe';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MediaUrlPipe } from '@shared/pipes/media-url.pipe';
import { IframeLoaderDirective } from '@shared/directives/iframe-loader';
import { I18nService } from '@core/i18n/i18n.service';
import { PlaybackPositionService, PlaybackTarget, formatPlaybackTime } from '@services/playback-position';
import { PlaybackPositionDirective } from '@shared/directives/playback-position';
import { PlaybackBookmarkComponent } from '@shared/components/playback-bookmark/playback-bookmark';
import { youtubeTrailerId } from '@shared/utils/trailer';

@Component({
  selector: 'df-movie-details',
  template: `
    <div class="min-h-screen w-full bg-df-background pb-20 overflow-x-hidden relative">
      @if (loadingOrPending()) {
        <!-- Skeleton Cinematic Backdrop -->
        <div class="relative w-full h-[40vh] md:h-[48vh] bg-linear-to-r from-df-surface via-df-overlay to-df-surface bg-size-[200%_100%] animate-shimmer overflow-hidden">
           <div class="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-df-background to-transparent z-10"></div>
        </div>
        <!-- Skeleton Content Area -->
        <div class="relative z-30 -mt-32 md:-mt-48 df-shell flex flex-col md:flex-row gap-8">
           <!-- Poster Skeleton -->
           <div class="hidden md:block w-1/4 shrink-0 shadow-2xl">
              <div class="aspect-poster rounded-lg bg-linear-to-r from-df-skeleton-soft via-df-skeleton to-df-skeleton-soft bg-size-[200%_100%] animate-shimmer ring-1 ring-df-ink/5"></div>
           </div>
           <!-- Info Skeleton -->
           <div class="flex-1 space-y-6 pt-4 w-full">
              <div class="h-10 md:h-14 bg-linear-to-r from-df-skeleton-soft via-df-skeleton to-df-skeleton-soft bg-size-[200%_100%] animate-shimmer rounded w-3/4"></div>
              <div class="flex gap-2">
                 <div class="h-6 w-16 bg-df-skeleton-soft rounded animate-pulse"></div>
                 <div class="h-6 w-20 bg-df-skeleton-soft rounded animate-pulse"></div>
              </div>
              <div class="space-y-3 max-w-3xl">
                 <div class="h-4 bg-linear-to-r from-df-skeleton-soft via-df-skeleton to-df-skeleton-soft bg-size-[200%_100%] animate-shimmer rounded w-full"></div>
                 <div class="h-4 bg-linear-to-r from-df-skeleton-soft via-df-skeleton to-df-skeleton-soft bg-size-[200%_100%] animate-shimmer rounded w-[90%]"></div>
                 <div class="h-4 bg-linear-to-r from-df-skeleton-soft via-df-skeleton to-df-skeleton-soft bg-size-[200%_100%] animate-shimmer rounded w-[80%]"></div>
              </div>
              <div class="h-12 w-40 bg-df-accent/20 rounded animate-pulse mt-8"></div>
           </div>
        </div>
      } @else if (hasError()) {
        <div class="flex flex-col items-center justify-center h-screen text-df-accent-text">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-16 h-16 mb-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p class="font-semibold text-xl">{{ i18n.t('details.damaged') }}</p>
          <button (click)="goBack()" class="mt-6 text-df-accent-text hover:text-df-ink transition-colors underline cursor-pointer">
            {{ i18n.t('details.backHome') }}
          </button>
        </div>
      } @else if (movie()) {
        <!-- Cinematic header: one landscape image instead of doubled low-resolution artwork. -->
        <header class="relative isolate df-container">
          <div class="absolute top-0 right-0 -z-10 h-[clamp(15rem,56vw,29rem)] md:h-full md:max-h-[38rem] w-full md:w-[78%] overflow-hidden pointer-events-none">
            @if (artwork(); as art) {
              <img [src]="art.src" [attr.srcset]="art.srcset" [attr.sizes]="art.srcset ? '(min-width: 768px) 78vw, 100vw' : null"
                   (error)="onArtworkError(art.src)" alt="" decoding="async" fetchpriority="high"
                   class="h-full w-full object-cover object-center" [class.md:max-w-[1000px]]="!art.srcset" [class.md:ml-auto]="!art.srcset" />
            }
            <div class="df-detail-scrim absolute inset-0 bg-linear-to-t from-df-background via-df-background/25 to-black/10"></div>
            <div class="hidden md:block absolute inset-0 bg-linear-to-r from-df-background via-df-background/35 to-transparent"></div>
          </div>

          <div class="df-shell relative z-10 pt-5">
            <button type="button" (click)="goBack()" [attr.aria-label]="i18n.t('details.backHome')"
                    class="size-11 flex items-center justify-center rounded-full border border-df-ink/15 bg-df-background/80 text-df-ink hover:bg-df-accent hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-df-ink cursor-pointer">
              <svg xmlns="http://www.w3.org/2000/svg" class="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
          </div>

          <div class="df-shell relative z-10 pt-[clamp(9rem,34vw,17rem)] sm:pt-40 md:pt-36 lg:pt-48 pb-8 md:pb-12 flex flex-col sm:flex-row sm:items-end gap-6 lg:gap-10 motion-safe:animate-df-enter">
          <!-- Left Column: Poster -->
          <div class="hidden sm:block w-40 md:w-52 lg:w-[clamp(220px,20vw,300px)] shrink-0">
            <div class="relative aspect-poster rounded-xl shadow-2xl overflow-hidden ring-1 ring-df-ink/15">
              @if (!posterFailed() && (movie()?.images?.poster || movie()?.images?.backdrop)) {
                <img [src]="movie()! | wpImage:'poster'" (error)="posterFailed.set(true)" class="w-full h-full object-cover" [alt]="movie()!.title" loading="lazy" decoding="async">
              } @else {
                <df-poster-placeholder [title]="movie()?.title || ''" />
              }
            </div>
          </div>

          <!-- Right Column: Info -->
          <div class="flex-1 min-w-0 text-df-ink">
            <div class="flex flex-wrap gap-2 mb-4">
              @if (getQuality()) { <df-badge [text]="getQuality()!" variant="accent" /> }
              @if (getYear()) { <df-badge [text]="getYear()!" variant="default" /> }
              <df-badge [text]="i18n.t('details.cinematic')" variant="default" />
              @if (movie()?.runtime && movie()?.runtime !== '0.0') {
                <df-badge [text]="movie()!.runtime + ' min'" variant="default" />
              }
              @if (movie()?.rating && movie()?.rating !== '0.0') {
                <div class="flex items-center gap-1 bg-df-surface px-2 py-0.5 rounded text-sm font-bold text-df-rating border border-df-border backdrop-blur-sm shadow">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  {{ movie()!.rating }}
                </div>
              }
            </div>

            <h1 class="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold tracking-tight leading-[1.08] mb-2 text-balance text-df-ink"
                [innerHTML]="movie()!.title">
            </h1>

            @if (movie()?.original_title && movie()!.original_title !== movie()!.title) {
              <p class="text-df-subtle font-medium mb-4 italic" [innerHTML]="movie()!.original_title"></p>
            }

            @if (movie()?.tagline) {
              <p class="text-df-ink/75 font-medium text-base mb-4">{{ movie()!.tagline }}</p>
            } @else {
              <div class="mb-6"></div>
            }

            <div class="text-sm md:text-base text-df-ink/85 max-w-3xl leading-relaxed"
                 [innerHTML]="movie()!.overview">
            </div>

            <div class="flex flex-wrap gap-2.5 mt-6">
              <button (click)="playMedia()" class="bg-df-accent hover:bg-df-accent-hover text-white font-semibold py-3 px-5 rounded-lg flex items-center justify-center gap-2 transition-colors text-center text-sm md:text-base cursor-pointer">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-6 h-6 shrink-0">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                </svg>
                {{ movieResume() ? i18n.t('details.resumeAt', { time: formatTime(movieResume()!.seconds) }) : i18n.t('details.watchNow') }}
              </button>

              <button (click)="myListService.toggleList(movie()!)"
                      class="bg-df-surface hover:bg-df-overlay border border-df-ink/15 text-df-ink font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors text-center text-sm md:text-base cursor-pointer">
                @if (myListService.isInList(movie()!._id)) {
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-df-accent-text" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                  </svg>
                  {{ i18n.t('details.inMyList') }}
                } @else {
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  {{ i18n.t('details.myList') }}
                }
              </button>

              <!-- Botón Compartir (Web Share API) -->
              <button (click)="shareMovie()"
                      [title]="i18n.t('details.share')"
                      class="bg-df-surface hover:bg-df-overlay border border-df-ink/15 text-df-ink py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer relative">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                @if (shareCopied()) {
                  <span class="absolute -top-8 left-1/2 -translate-x-1/2 bg-green-700 text-white text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap animate-fade-in">
                    {{ i18n.t('details.copied') }}
                  </span>
                }
              </button>

              @if (trailerId()) {
                <button (click)="openTrailer()"
                        class="bg-df-surface hover:bg-df-overlay border border-df-ink/15 text-df-ink font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm md:text-base cursor-pointer">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-df-accent-text" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/>
                  </svg>
                  {{ i18n.t('details.trailer') }}
                </button>
              }
            </div>
          </div>

          </div>
        </header>

        <!-- COMPONENTES EXTENDIDOS (TABS: REPRODUCTORES, DESCARGAS, REPARTO...) -->
        @defer (on viewport; prefetch on idle) {
          <div id="media-details-tabs" class="df-shell pb-16 md:pb-24 text-df-ink relative z-30 scroll-mt-24">

          <!-- TABS NAVIGATION SCROLLABLE ON MOBILE -->
          <div class="flex gap-2 border-b border-df-ink/10 mb-6 pt-3 overflow-x-auto hide-scrollbar snap-x w-full">
            @if (movie()?.type === 'tvshows' || movie()?.type === 'animes') {
              <button (click)="activeTab.set('EPISODIOS')"
                      [class.text-df-ink]="activeTab() === 'EPISODIOS'"
                      [class.border-df-accent]="activeTab() === 'EPISODIOS'"
                      class="shrink-0 snap-start whitespace-nowrap px-3 md:px-4 py-3 font-semibold text-sm transition-colors border-b-2 hover:text-df-ink cursor-pointer"
                      [class.text-df-subtle]="activeTab() !== 'EPISODIOS'"
                      [class.border-transparent]="activeTab() !== 'EPISODIOS'">
                {{ i18n.t('details.episodes') }}
              </button>
            }
            @if (movie()?.type === 'movies' || selectedEpisodeId()) {
              <button (click)="activeTab.set('REPRODUCIR')"
                      [class.text-df-ink]="activeTab() === 'REPRODUCIR'"
                      [class.border-df-accent]="activeTab() === 'REPRODUCIR'"
                      class="shrink-0 snap-start whitespace-nowrap px-3 md:px-4 py-3 font-semibold text-sm transition-colors border-b-2 hover:text-df-ink cursor-pointer"
                      [class.text-df-subtle]="activeTab() !== 'REPRODUCIR'"
                      [class.border-transparent]="activeTab() !== 'REPRODUCIR'">
                {{ (movie()?.type === 'tvshows' || movie()?.type === 'animes') ? i18n.t('details.watchEpisode') : i18n.t('details.player') }}
              </button>
            }
            <button (click)="activeTab.set('REPARTO')"
                    [class.text-df-ink]="activeTab() === 'REPARTO'"
                    [class.border-df-accent]="activeTab() === 'REPARTO'"
                    class="shrink-0 snap-start whitespace-nowrap px-3 md:px-4 py-3 font-semibold text-sm transition-colors border-b-2 hover:text-df-ink cursor-pointer"
                    [class.text-df-subtle]="activeTab() !== 'REPARTO'"
                    [class.border-transparent]="activeTab() !== 'REPARTO'">
              {{ i18n.t('details.cast') }}
            </button>
            <button (click)="activeTab.set('GALERÍA')"
                    [class.text-df-ink]="activeTab() === 'GALERÍA'"
                    [class.border-df-accent]="activeTab() === 'GALERÍA'"
                    class="shrink-0 snap-start whitespace-nowrap px-3 md:px-4 py-3 font-semibold text-sm transition-colors border-b-2 hover:text-df-ink cursor-pointer"
                    [class.text-df-subtle]="activeTab() !== 'GALERÍA'"
                    [class.border-transparent]="activeTab() !== 'GALERÍA'">
              {{ i18n.t('details.gallery') }}
            </button>
            <button (click)="activeTab.set('SIMILARES')"
                    [class.text-df-ink]="activeTab() === 'SIMILARES'"
                    [class.border-df-accent]="activeTab() === 'SIMILARES'"
                    class="shrink-0 snap-start whitespace-nowrap px-3 md:px-4 py-3 font-semibold text-sm transition-colors border-b-2 hover:text-df-ink cursor-pointer"
                    [class.text-df-subtle]="activeTab() !== 'SIMILARES'"
                    [class.border-transparent]="activeTab() !== 'SIMILARES'">
              {{ i18n.t('details.similar') }}
            </button>
            @if (trailerId()) {
              <button (click)="openTrailer()"
                      [class.text-df-ink]="activeTab() === 'TRAILER'"
                      [class.border-df-accent]="activeTab() === 'TRAILER'"
                      class="shrink-0 snap-start whitespace-nowrap px-3 md:px-4 py-3 font-semibold text-sm transition-colors border-b-2 hover:text-df-ink cursor-pointer"
                      [class.text-df-subtle]="activeTab() !== 'TRAILER'"
                      [class.border-transparent]="activeTab() !== 'TRAILER'">
                {{ i18n.t('details.trailerTab') }}
              </button>
            }
          </div>

          <!-- TABS CONTENT -->
          <div class="min-h-50">
            @switch (activeTab()) {

              @case ('EPISODIOS') {
                <div class="motion-safe:animate-df-enter flex flex-col gap-4">
                  <!-- Control de Temporada -->
                  <div class="flex flex-wrap gap-3 justify-between items-center bg-df-surface border border-df-ink/10 py-3 px-4 rounded-xl">
                    <h2 class="text-df-ink font-bold text-lg md:text-xl">{{ i18n.t('details.selectEpisode') }}</h2>
                    <div class="relative min-w-40">
                      <select [ngModel]="selectedSeason()" (ngModelChange)="selectedSeason.set($event)"
                              class="w-full bg-df-surface border border-df-ink/20 text-df-ink font-bold py-2 px-4 rounded-md focus:outline-none focus:border-df-accent appearance-none cursor-pointer hover:bg-df-ink/5 transition-colors">
                        @if (episodesResponse()?.seasons) {
                          @for (s of episodesResponse()!.seasons; track s) {
                            <option [value]="s">{{ i18n.t('details.season', { n: s }) }}</option>
                          }
                        } @else {
                          <option value="1">{{ i18n.t('details.season', { n: 1 }) }}</option>
                        }
                      </select>
                      <!-- Custom caret icon -->
                      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-df-ink">
                        <svg class="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                      </div>
                    </div>
                  </div>

                  <!-- Lista de Episodios -->
                  @if (!episodesResponse()?.posts) {
                    <div class="text-center py-10 text-df-subtle font-bold animate-pulse">{{ i18n.t('details.loadingEpisodes') }}</div>
                  } @else {

                    <!-- Botón Continuar Viendo -->
                    @if (lastWatchedEpisode()) {
                      <div class="flex items-center gap-3 bg-df-accent/10 border border-df-accent/30 rounded-xl px-5 py-3 mb-2">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-df-accent-text shrink-0" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z"/>
                        </svg>
                        <div class="flex-1 min-w-0">
                          <p class="text-df-ink font-bold text-sm truncate">{{ i18n.t('details.continueWatching') }}</p>
                          <p class="text-df-subtle text-xs truncate">T{{ lastWatchedEpisode()!.seasonNumber }} · E{{ lastWatchedEpisode()!.episodeNumber }} · {{ lastWatchedEpisode()!.title }}</p>
                          @if (lastWatchedEpisode()!.progressSeconds > 0) {
                            <p class="text-xs text-df-muted">{{ i18n.t('details.positionSaved', { time: formatTime(lastWatchedEpisode()!.progressSeconds) }) }}</p>
                          }
                        </div>
                        <button (click)="resumeLastEpisode()"
                                class="shrink-0 bg-df-accent hover:bg-df-accent-dark text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer active:scale-95">
                          {{ i18n.t('details.resume') }}
                        </button>
                      </div>
                    }

                    <div class="flex flex-col gap-3">
                      @for (ep of episodesResponse()!.posts; track ep._id) {
                        <button (click)="playEpisode(ep)"
                                class="flex items-center gap-4 text-left p-4 md:p-5 bg-df-elevated hover:bg-df-ink/10 border border-df-ink/5 transition-colors rounded-xl group relative overflow-hidden cursor-pointer"
                                [class.border-df-accent]="selectedEpisodeId() === ep._id"
                                [class.border-green-600/50]="isEpisodeWatched(ep) && selectedEpisodeId() !== ep._id">

                          <!-- Número de capítulo gigante -->
                          <div class="min-w-8 md:min-w-12 text-center text-xl md:text-3xl font-semibold tabular-nums text-df-muted shrink-0">
                            {{ ep.episode_number }}
                          </div>

                          <div class="flex flex-col flex-1 z-10 min-w-0">
                            <div class="flex items-center gap-2 flex-wrap">
                              <h3 class="text-df-ink font-bold text-base md:text-lg group-hover:text-df-accent-text transition-colors leading-tight truncate">
                                {{ ep.title.split(': ').pop() || ep.title }}
                              </h3>
                              <!-- Badge VISTO -->
                              @if (isEpisodeWatched(ep)) {
                                <span class="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-df-positive bg-green-500/15 border border-green-500/30 px-2 py-0.5 rounded-full shrink-0">
                                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                                  </svg>
                                  {{ i18n.t('details.watched') }}
                                </span>
                              }
                            </div>
                            <p class="text-df-subtle text-xs md:text-sm font-medium mt-1">{{ i18n.t('details.seasonEpisode', { s: ep.season_number, e: ep.episode_number }) }}</p>

                            @if (episodeBookmark(ep); as position) {
                              @if (position.seconds > 0 && !position.completed) {
                                <p class="mt-1 text-xs text-df-muted tabular-nums">{{ i18n.t('details.positionSaved', { time: formatTime(position.seconds) }) }}</p>
                              }
                            }
                            <!-- Barra de progreso (si hay progreso parcial) -->
                            @if (!isEpisodeWatched(ep) && episodePercent(ep) > 0) {
                              <div class="mt-2 h-0.5 w-full bg-df-ink/10 rounded-full overflow-hidden">
                                <div class="h-full bg-df-accent rounded-full transition-all"
                                     [style.width.%]="episodePercent(ep)"></div>
                              </div>
                            }
                          </div>

                          <!-- Icono derecho: check si visto, play si no -->
                          <div class="w-12 h-12 rounded-full border-2 flex items-center justify-center shrink-0 transition-all group-hover:bg-df-accent group-hover:border-df-accent"
                               [class.border-green-500]="isEpisodeWatched(ep) && selectedEpisodeId() !== ep._id"
                               [class.bg-green-500/10]="isEpisodeWatched(ep) && selectedEpisodeId() !== ep._id"
                               [class.border-df-ink/20]="!isEpisodeWatched(ep) || selectedEpisodeId() === ep._id">
                            @if (isEpisodeWatched(ep) && selectedEpisodeId() !== ep._id) {
                              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-df-positive group-hover:text-df-ink transition-colors" viewBox="0 0 20 20" fill="currentColor">
                                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                              </svg>
                            } @else {
                              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-df-ink ml-1" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            }
                          </div>
                        </button>
                      }
                    </div>
                  }
                </div>
              }

              @case ('REPRODUCIR') {
                <div class="motion-safe:animate-df-enter flex flex-col gap-4">
                  @if (allEmbeds().length === 0) {
                    <div class="text-df-subtle min-h-75 flex items-center justify-center border border-df-ink/5 rounded-xl bg-df-elevated">
                      {{ i18n.t('details.searchingLinks') }}
                    </div>
                  } @else {
                    <!-- Iframe Container (solo visible cuando NO está en theater mode) -->
                    <div class="df-cinema w-full aspect-video bg-df-surface rounded-xl md:rounded-2xl overflow-hidden relative border border-df-ink/10 flex items-center justify-center group">
                      @if (currentEmbed()) {
                        @if (isTheaterMode()) {
                          <!-- Placeholder: el video se muestra en el modal -->
                          <div class="flex flex-col items-center gap-3 text-center p-4">
                            <div class="w-16 h-16 rounded-full bg-df-accent/20 flex items-center justify-center border border-df-accent/30">
                              <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8 text-df-accent-text" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z"/>
                              </svg>
                            </div>
                            <p class="text-df-accent-text font-bold text-sm">{{ i18n.t('details.theater') }}</p>
                            <button (click)="isTheaterMode.set(false)" class="text-xs text-df-subtle hover:text-df-ink underline cursor-pointer transition-colors">
                              {{ i18n.t('details.normalMode') }}
                            </button>
                          </div>
                        } @else {
                          <!-- CLICK-TO-PLAY: Solo mostrar iframe si el usuario lo activó -->
                          @if (!playerActivated()) {
                            <!-- Poster con botón de reproducir -->
                            <button type="button" class="absolute inset-0 flex flex-col items-center justify-center bg-df-surface cursor-pointer group/play focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-df-ink"
                                 (click)="activatePlayer()">
                              @if (artwork(); as art) {
                                <img [src]="art.src" [attr.srcset]="art.srcset" [attr.sizes]="art.srcset ? '90vw' : null"
                                     (error)="onArtworkError(art.src)" alt="" loading="lazy" decoding="async"
                                     class="absolute inset-0 w-full h-full object-cover" [class.md:max-w-[1000px]]="!art.srcset" [class.mx-auto]="!art.srcset" />
                              }
                              <div class="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-black/10"></div>
                              <!-- Botón Play -->
                              <div class="relative z-10 flex flex-col items-center gap-3">
                                <div class="size-14 md:size-20 rounded-full bg-df-accent flex items-center justify-center shadow-xl
                                            motion-safe:group-hover/play:scale-105 transition-transform duration-200">
                                  <svg xmlns="http://www.w3.org/2000/svg" class="w-10 h-10 text-df-ink translate-x-0.5" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M8 5v14l11-7z"/>
                                  </svg>
                                </div>
                                <span class="text-df-ink font-bold text-sm tracking-wider uppercase">{{ i18n.t('details.play') }}</span>
                                @if (currentEmbed()) {
                                  <span class="text-df-subtle text-xs">{{ currentEmbed()!.server }} &bull; {{ currentEmbed()!.lang }}</span>
                                }
                              </div>
                            </button>
                          } @else {
                            <!-- Loading state -->
                            @if (iframeLoading()) {
                              <div class="absolute inset-0 flex items-center justify-center bg-black z-10">
                                <div class="flex flex-col items-center gap-3">
                                  <div class="w-12 h-12 border-4 border-df-accent/30 border-t-df-accent rounded-full animate-spin"></div>
                                  <p class="text-df-subtle text-sm font-medium">{{ i18n.t('details.loadingVideo') }}</p>
                                </div>
                              </div>
                            }
                            <!-- Error state -->
                            @if (iframeError()) {
                              <div class="absolute inset-0 flex items-center justify-center bg-black z-20 p-6">
                                <div class="text-center max-w-sm">
                                  <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-df-accent/20 flex items-center justify-center border border-df-accent/30">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8 text-df-accent-text" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                  </div>
                                  <h3 class="text-df-ink font-bold text-lg mb-2">{{ i18n.t('details.videoError') }}</h3>
                                  <p class="text-df-subtle text-sm mb-4">{{ i18n.t('details.serverUnavailable') }}</p>
                                  <div class="flex flex-col gap-2">
                                    <button (click)="tryNextServer()" class="bg-df-accent hover:bg-df-accent-dark text-white font-bold py-2.5 px-6 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2">
                                      <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                      </svg>
                                      {{ hasMoreServers() ? i18n.t('details.tryOtherServer') : i18n.t('details.retry') }}
                                    </button>
                                    <a [href]="hackstorePostUrl()" target="_blank" class="bg-df-ink/10 hover:bg-df-ink/20 text-df-ink text-sm font-bold py-2.5 px-6 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2">
                                      {{ i18n.t('details.viewOriginal') }}
                                    </a>
                                  </div>
                                </div>
                              </div>
                            }
                            @if (playerUrl()) {
                              <iframe
                                [src]="playerUrl()! | safe:'resourceUrl'"
                                class="absolute inset-0 w-full h-full"
                                allowfullscreen
                                dfIframeLoader
                                [dfPlaybackPosition]="bookmarkTarget()"
                                [timeoutMs]="10000"
                                (loadError)="onIframeError()"
                                (loadTimeout)="onIframeTimeout()"
                                (loadSuccess)="onIframeSuccess()">
                              </iframe>
                            }
                          }
                        }
                      }
                    </div>

                    <df-playback-bookmark [target]="bookmarkTarget()" />
                    <!-- Server Selector Responsive -->
                    <div class="flex flex-wrap gap-2 p-3 md:p-4 bg-df-surface border border-df-ink/10 rounded-xl">
                      @for (embed of allEmbeds(); track $index) {
                        <button (click)="selectedEmbedIndex.set($index); playerActivated.set(false); iframeError.set(false)"
                                [class.bg-df-accent]="selectedEmbedIndex() === $index"
                                [class.text-white]="selectedEmbedIndex() === $index"
                                [class.shadow-df-glow]="selectedEmbedIndex() === $index"
                                [class.scale-105]="selectedEmbedIndex() === $index"
                                [class.border-df-accent]="selectedEmbedIndex() === $index"
                                [class.bg-df-ink/5]="selectedEmbedIndex() !== $index"
                                [class.text-df-subtle]="selectedEmbedIndex() !== $index"
                                [class.border-df-ink/10]="selectedEmbedIndex() !== $index"
                                class="shrink-0 whitespace-nowrap px-3 md:px-4 py-2.5 rounded-lg text-xs md:text-sm font-semibold transition-colors border cursor-pointer hover:bg-df-ink/10">
                          {{ embed.server || i18n.t('details.serverFallback', { n: $index + 1 }) }} ({{ embed.lang }})
                        </button>
                      }

                      <!-- Manual Error Link: siempre visible cuando el player está activo -->
                      @if (playerActivated() && !iframeError()) {
                        <div class="w-full flex justify-end mt-1">
                          <button (click)="triggerManualError()" class="text-[10px] text-df-subtle hover:text-df-accent-text transition-colors flex items-center gap-1 opacity-60 hover:opacity-100 cursor-pointer">
                            <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            {{ i18n.t('details.notLoading') }}
                          </button>
                        </div>
                      }
                    </div>
                  }
                </div>
              }

              @case ('DESCARGAS') {
                <div class="animate-fade-in max-w-5xl mx-auto flex flex-col gap-3">
                  @if (groupedDownloads().length === 0) {
                    <div class="text-df-subtle min-h-30 flex items-center justify-center bg-df-ink/5 rounded-xl border border-df-ink/5">
                      {{ i18n.t('details.checkingDownloads') }}
                    </div>
                  } @else {
                    @for (group of groupedDownloads(); track group.quality) {
                      <details class="group bg-df-elevated border border-df-ink/5 rounded-xl overflow-hidden transition-all duration-300">
                        <summary class="flex flex-col md:flex-row items-center cursor-pointer p-4 md:p-6 list-none hover:bg-df-ink/5 transition-colors gap-4 relative">

                          <!-- Ocultar el marcador nativo de "details" -->
                          <style>details > summary::-webkit-details-marker { display: none; }</style>

                          <!-- Izquierda: Icono y Título (Calidad) -->
                          <div class="flex items-center gap-4 w-full md:w-auto">
                            <!-- Icono Estilo Llama Azul (Referencia de la imagen) -->
                            <div class="text-df-info shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M17.5 10c0 4.142-3.358 7.5-7.5 7.5s-7.5-3.358-7.5-7.5c0-1.745.59-3.35 1.583-4.633.344-.446.996-.401 1.28.093.59.99 1.63 1.624 2.802 1.583l.116-.008c.51-.059.957-.428 1.1-.926l.86-2.905c.16-.54.84-.716 1.26-.33.328.3.626.638.887 1.002.324.453.948.514 1.346.126 1.134-1.104 1.956-2.58 2.215-4.249.096-.61.85-.758 1.18-.235C16.892 4)94 17.5 7.24 17.5 10z"/>
                                <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zM12 20c-4.418 20-8-3.582-8-8s3.582-8 8-8 8 3.582 8 8-3.582 8-8 8z" opacity=".1"/>
                              </svg>
                            </div>
                            <h3 class="text-lg md:text-xl font-bold text-df-ink tracking-wide shrink-0 min-w-50">{{ group.quality }}</h3>
                          </div>

                          <!-- Centro: Datos Técnicos -->
                          <div class="flex items-center gap-3 md:gap-8 flex-1 w-full md:w-auto overflow-x-auto hide-scrollbar text-center">
                             <!-- Formato -->
                             <div class="bg-df-elevated rounded-lg py-2 px-4 border border-df-ink/5 min-w-25">
                                <p class="text-df-ink font-medium text-sm">{{ group.format }}</p>
                                <p class="text-df-subtle text-xs">{{ i18n.t('details.format') }}</p>
                             </div>
                             <!-- Tamaño -->
                             <div class="bg-df-elevated rounded-lg py-2 px-4 border border-df-ink/5 min-w-25">
                                <p class="text-df-ink font-medium text-sm">{{ group.size }}</p>
                                <p class="text-df-subtle text-xs">{{ i18n.t('details.size') }}</p>
                             </div>
                             <!-- Resolución -->
                             <div class="bg-df-elevated rounded-lg py-2 px-4 border border-df-ink/5 min-w-35">
                                <p class="text-df-ink font-medium text-sm">{{ group.resolution }}</p>
                                <p class="text-df-subtle text-xs">{{ i18n.t('details.resolution') }}</p>
                             </div>
                          </div>

                          <!-- Derecha: Botón Dropdown (Rojo estilo DarkFlix) -->
                          <div class="w-full md:w-auto mt-4 md:mt-0 flex justify-end">
                            <div class="bg-df-accent-dark hover:bg-df-accent text-white px-6 py-3 rounded text-sm md:text-base font-bold flex items-center justify-between min-w-45 transition-colors gap-4">
                              <span>{{ i18n.t('details.download') }}</span>
                              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 transform group-open:rotate-180 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                              </svg>
                            </div>
                          </div>
                        </summary>

                        <!-- Contenido Desplegable: Lista de Enlaces -->
                        <div class="p-6 bg-df-elevated border-t border-df-ink/5 flex flex-col gap-3">
                          @for (dl of group.links; track dl.url) {
                            <a [href]="hackstorePostUrl()" target="_blank" class="flex justify-between items-center p-3 md:p-4 bg-df-ink/5 hover:bg-df-ink/10 rounded-xl border border-df-ink/5 transition-all text-sm md:text-base group/link overflow-hidden relative cursor-pointer shadow-lg hover:border-df-ink/20">
                               <!-- Shine effect -->
                               <div class="absolute inset-0 bg-linear-to-r from-transparent via-df-ink/5 to-transparent -translate-x-full group-hover/link:translate-x-full transition-transform duration-1000 z-0 pointer-events-none"></div>

                               <!-- Info Container -->
                               <div class="flex items-center gap-4 z-10">
                                  <!-- Server Icons Customization -->
                                  @if (dl.url.includes('mega.nz')) {
                                     <div class="w-10 h-10 rounded-full bg-[radial-gradient(ellipse_at_center,var(--tw-gradient-stops))] from-df-accent-strong/40 to-black flex items-center justify-center shrink-0 border border-df-accent/50 shadow-df-glow">
                                        <span class="font-black text-white text-lg tracking-tighter shadow-black drop-shadow-md">M</span>
                                     </div>
                                  } @else if (dl.url.includes('mediafire')) {
                                     <div class="w-10 h-10 rounded-full bg-[radial-gradient(ellipse_at_center,var(--tw-gradient-stops))] from-blue-600/40 to-black flex items-center justify-center shrink-0 border border-blue-500/50 shadow-[0_0_15px_rgba(37,99,235,0.3)]">
                                        <span class="font-black text-white px-2">mf</span>
                                     </div>
                                  } @else if (dl.url.includes('1fichier')) {
                                     <div class="w-10 h-10 rounded-full bg-[radial-gradient(ellipse_at_center,var(--tw-gradient-stops))] from-orange-600/40 to-black flex items-center justify-center shrink-0 border border-orange-500/50 shadow-[0_0_15px_rgba(234,88,12,0.3)]">
                                        <span class="font-black text-white text-xs">1F</span>
                                     </div>
                                  } @else if (dl.url.includes('utorrent')) {
                                     <div class="w-10 h-10 rounded-full bg-[radial-gradient(ellipse_at_center,var(--tw-gradient-stops))] from-green-600/40 to-black flex items-center justify-center shrink-0 border border-green-500/50 shadow-[0_0_15px_rgba(22,163,74,0.3)]">
                                        <span class="font-black text-white text-xs">µT</span>
                                     </div>
                                  } @else {
                                     <div class="w-10 h-10 rounded-full bg-gray-500/20 flex items-center justify-center shrink-0 border border-gray-500/50 text-df-subtle">
                                       <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                         <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                       </svg>
                                     </div>
                                  }

                                  <div class="flex flex-col">
                                    <span class="font-bold text-df-ink/85 group-hover/link:text-df-ink transition-colors capitalize md:text-lg">
                                       {{ dl.server || dl.url.split('/')[2].replace('www.', '').split('.')[0] }}
                                    </span>
                                    <span class="text-[10px] md:text-xs text-df-subtle flex items-center gap-1 group-hover/link:text-df-subtle transition-colors">
                                       <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 text-df-rating" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                      </svg>
                                      {{ i18n.t('details.protectedLink') }}
                                    </span>
                                  </div>
                               </div>

                               <!-- Right Accents -->
                               <div class="flex items-center gap-3 md:gap-6 z-10">
                                 <span class="text-df-subtle font-medium tracking-wide text-[10px] md:text-xs bg-df-elevated px-3 py-1.5 rounded-lg hidden sm:inline-block border border-df-ink/5 uppercase shadow-inner">{{ dl.lang }}</span>
                                 <div class="text-df-accent-text group-hover/link:scale-110 transition-transform bg-df-accent/10 p-2 md:p-3 rounded-full border border-df-accent/20 flex items-center gap-1">
                                   <!-- External link icon instead of download to indicate redirect -->
                                   <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-4 h-4 md:w-5 md:h-5">
                                     <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                                   </svg>
                                 </div>
                               </div>
                            </a>
                          }
                        </div>
                      </details>
                    }
                  }
                </div>
              }

              @case ('REPARTO') {
                <div class="motion-safe:animate-df-enter">
                  @if (castState().length === 0) {
                    <div class="text-df-subtle">{{ i18n.t('details.loadingCast') }}</div>
                  } @else {
                    <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8 gap-x-4 gap-y-8 pb-6 justify-items-center">
                      @for (actor of castState(); track actor.term_id) {
                        <div class="flex flex-col items-center w-full max-w-30">
                          <div class="size-14 md:size-20 rounded-full overflow-hidden mb-3 border-2 border-df-ink/10 bg-df-card relative">
                            <!-- Si la API provee path local, usualmente es de la base TMDB -->
                            @if (actor.meta?.profile_path; as path) {
                               <img [src]="'https://image.tmdb.org/t/p/w276_and_h350_face' + path" class="w-full h-full object-cover shadow-inner hover:scale-110 transition-transform duration-500">
                            } @else {
                               <div class="w-full h-full flex items-center justify-center text-3xl font-bold text-df-subtle">{{ actor.term_name.charAt(0) }}</div>
                            }
                          </div>
                          <p class="text-df-ink text-center font-bold text-xs md:text-sm leading-tight mb-1 line-clamp-2 px-1">{{ actor.term_name }}</p>
                          <p class="text-df-subtle text-center text-[10px] md:text-xs leading-tight line-clamp-2 px-1">{{ actor.meta?.character || actor.dep }}</p>
                        </div>
                      }
                    </div>
                  }
                </div>
              }

              @case ('SIMILARES') {
                <div class="motion-safe:animate-df-enter">
                  @if (relatedState().length === 0) {
                    <div class="text-df-subtle">{{ i18n.t('details.searchingRelated') }}</div>
                  } @else {
                    <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      @for (rel of relatedState(); track rel._id) {
                        <a [routerLink]="rel | mediaUrl" class="block relative aspect-2/3 rounded-lg overflow-hidden group border border-df-ink/5 bg-df-card">
                          <img [src]="rel | wpImage:'poster'" (error)="onImageError($event)" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                          <div class="df-cinema absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4">
                            <p class="text-df-ink text-center font-bold text-sm leading-tight border-b-2 border-df-accent pb-1">{{ rel.title }}</p>
                          </div>
                        </a>
                      }
                    </div>
                  }
                </div>
              }

              @case ('GALERÍA') {
                <div class="motion-safe:animate-df-enter">
                  @if (galleryImages().length === 0) {
                    <div class="text-df-subtle py-8">{{ i18n.t('details.noGallery') }}</div>
                  } @else {
                    <!-- Grid of thumbnails -->
                    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      @for (img of galleryImages(); track img; let i = $index) {
                        <div (click)="lightboxIndex.set(i)"
                             class="relative aspect-video rounded-lg overflow-hidden cursor-pointer group border border-df-ink/5 bg-df-card">
                          <img [src]="'https://image.tmdb.org/t/p/w780' + img"
                               class="w-full h-full object-cover group-hover:scale-105 group-hover:brightness-75 transition-all duration-500"
                               loading="lazy">
                          <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-df-ink drop-shadow-lg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM10.5 7.5v6m3-3h-6" />
                            </svg>
                          </div>
                        </div>
                      }
                    </div>
                  }
                </div>

                <!-- LIGHTBOX OVERLAY -->
                @if (lightboxIndex() !== null) {
                  <div class="df-cinema fixed inset-0 z-300 bg-black/95 backdrop-blur-md flex items-center justify-center animate-fade-in"
                       (click)="lightboxIndex.set(null)">
                    <!-- Prev -->
                    <button (click)="$event.stopPropagation(); lightboxIndex.set((lightboxIndex()! - 1 + galleryImages().length) % galleryImages().length)"
                            class="absolute left-2 md:left-6 z-10 bg-black/60 hover:bg-df-accent hover:text-white text-df-ink rounded-full p-3 border border-df-ink/10 transition-all cursor-pointer shadow-2xl">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                      </svg>
                    </button>
                    <!-- Image -->
                    <img [src]="'https://image.tmdb.org/t/p/w1280' + galleryImages()[lightboxIndex()!]"
                         (click)="$event.stopPropagation()"
                         class="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl border border-df-ink/10">
                    <!-- Next -->
                    <button (click)="$event.stopPropagation(); lightboxIndex.set((lightboxIndex()! + 1) % galleryImages().length)"
                            class="absolute right-2 md:right-6 z-10 bg-black/60 hover:bg-df-accent hover:text-white text-df-ink rounded-full p-3 border border-df-ink/10 transition-all cursor-pointer shadow-2xl">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                      </svg>
                    </button>
                    <!-- Counter + close -->
                    <div class="absolute top-4 right-4 flex items-center gap-3">
                      <span class="text-df-ink/70 text-sm font-medium">{{ lightboxIndex()! + 1 }} / {{ galleryImages().length }}</span>
                      <button (click)="lightboxIndex.set(null)" class="bg-black/60 hover:bg-df-accent hover:text-white text-df-ink rounded-full p-2 border border-df-ink/10 transition-all cursor-pointer">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                }
              }
              @case ('TRAILER') {
                <div class="motion-safe:animate-df-enter flex flex-col items-center">
                  @if (trailerUrl()) {
                    <div class="df-cinema w-full aspect-video rounded-2xl overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.7)] border border-df-ink/10 bg-black relative group">

                      @if (!showTrailerPlayer()) {
                        <!-- Poster Overlay View -->
                        <div class="absolute inset-0 z-10 flex items-center justify-center cursor-pointer overflow-hidden" (click)="showTrailerPlayer.set(true)">
                          <!-- Backdrop with blur-in effect -->
                          @if (artwork(); as art) {
                            <img [src]="art.src" [attr.srcset]="art.srcset" [attr.sizes]="art.srcset ? '90vw' : null"
                                 (error)="onArtworkError(art.src)" alt="" loading="lazy" decoding="async"
                                 class="absolute inset-0 w-full h-full object-cover brightness-75" [class.md:max-w-[1000px]]="!art.srcset" [class.mx-auto]="!art.srcset">
                          }

                          <!-- Glassmorphism Content -->
                          <div class="absolute inset-0 bg-black/20 flex flex-col items-center justify-center gap-6">
                            <!-- Glowing Play Button -->
                            <div class="size-14 md:size-20 rounded-full bg-df-accent flex items-center justify-center shadow-df-glow-lg group-hover:scale-110 transition-transform duration-500 relative">
                               <svg xmlns="http://www.w3.org/2000/svg" class="w-10 h-10 md:w-14 md:h-14 text-df-ink ml-2" fill="currentColor" viewBox="0 0 24 24">
                                 <path d="M8 5v14l11-7z" />
                               </svg>
                            </div>

                            <div class="text-center">
                              <p class="text-df-ink font-black text-xl md:text-3xl uppercase tracking-tighter drop-shadow-2xl">{{ i18n.t('details.playTrailer') }}</p>
                              <p class="text-df-ink/60 text-xs md:text-sm font-bold uppercase tracking-widest mt-1">{{ i18n.t('details.officialTeaser') }}</p>
                            </div>
                          </div>
                        </div>
                      } @else {
                        <!-- Actual YouTube Iframe -->
                        <iframe [src]="trailerUrl()!"
                                class="w-full h-full"
                                frameborder="0"
                                allow="autoplay; encrypted-media; picture-in-picture"
                                allowfullscreen>
                        </iframe>
                      }

                      <!-- Decorative corner accents -->
                      <div class="absolute top-0 left-0 w-24 h-24 border-t-2 border-l-2 border-df-accent/40 rounded-tl-2xl pointer-events-none group-hover:border-df-accent/70 transition-colors z-20"></div>
                      <div class="absolute bottom-0 right-0 w-24 h-24 border-b-2 border-r-2 border-df-accent/40 rounded-br-2xl pointer-events-none group-hover:border-df-accent/70 transition-colors z-20"></div>
                    </div>

                    <div class="mt-10 flex flex-col md:flex-row items-center justify-between w-full max-w-5xl gap-6">
                      <div class="text-center md:text-left">
                        <h3 class="text-2xl md:text-3xl font-black text-df-ink mb-2 uppercase tracking-tight">{{ i18n.t('details.officialTrailer') }}</h3>
                        <p class="text-df-subtle max-w-2xl text-sm md:text-base font-medium">
                          {{ i18n.t('details.trailerEnjoy') }} <span class="text-df-ink font-bold">{{ movie()?.title }}</span>.
                          {{ i18n.t('details.trailerReady') }}
                        </p>
                      </div>
                      <button (click)="playMedia()" class="shrink-0 bg-df-ink text-df-inverse hover:bg-df-accent hover:text-white font-black py-3 px-8 rounded-full transition-all active:scale-95 uppercase tracking-widest text-xs cursor-pointer shadow-2xl">
                        {{ i18n.t('details.watchMovieNow') }}
                      </button>
                    </div>
                  } @else {
                    <div class="text-df-subtle py-20 flex flex-col items-center gap-6 bg-df-ink/5 w-full rounded-2xl border border-df-ink/5">
                      <div class="w-20 h-20 rounded-full bg-df-ink/5 flex items-center justify-center border border-df-ink/10">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <p class="font-bold tracking-wide uppercase text-xs">{{ i18n.t('details.trailerUnavailable') }}</p>
                    </div>
                  }
                </div>
              }
            }
          </div>
        </div>
      } @placeholder {
        <div id="media-details-tabs" class="df-shell pb-24 flex flex-col items-center justify-center min-h-64 text-df-muted scroll-mt-24">
          <div class="w-10 h-10 border-4 border-df-ink/5 border-t-df-accent rounded-full animate-spin mb-4"></div>
          <p class="text-xs font-bold uppercase tracking-widest animate-pulse">{{ i18n.t('details.loadingDetails') }}</p>
        </div>
      }

        <!-- THEATER MODE MODAL (OVERLAY DE PANTALLA COMPLETA) -->
        @if (isTheaterMode()) {
          <div class="df-cinema fixed inset-0 z-100 bg-black flex flex-col animate-fade-in overflow-hidden">

          <!-- Top Bar: Título + Cerrar (flotante) -->
          <div class="absolute top-0 left-0 right-0 z-50 px-4 md:px-6 py-3 bg-linear-to-b from-black/90 to-transparent">
            <div class="flex items-center justify-between max-w-7xl mx-auto">
              <h2 class="text-df-ink font-bold tracking-wide text-sm md:text-lg uppercase drop-shadow-md truncate flex-1 mr-4">
                {{ movie()?.title }} <span class="mx-1 text-df-accent-text">•</span> <span class="font-normal text-df-subtle capitalize">{{ currentEmbed()?.server || i18n.t('details.server') }}</span>
              </h2>
              <button (click)="isTheaterMode.set(false)" aria-label="Cerrar reproductor" class="text-df-ink bg-df-ink/10 hover:bg-df-accent hover:text-white border border-df-ink/10 rounded-full p-3 md:p-2.5 transition-all backdrop-blur-md cursor-pointer shadow-2xl shrink-0 active:scale-90">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div class="max-w-sm ml-auto mt-2">
              <df-playback-bookmark [target]="bookmarkTarget()" />
            </div>
          </div>

          <!-- Video Player Iframe -->
          <div class="flex-1 w-full relative bg-black min-h-0">
             @if (currentEmbed()) {
               <!-- Loading state -->
               @if (iframeLoading()) {
                 <div class="absolute inset-0 flex items-center justify-center bg-black z-10">
                   <div class="flex flex-col items-center gap-3">
                     <div class="w-12 h-12 border-4 border-df-accent/30 border-t-df-accent rounded-full animate-spin"></div>
                     <p class="text-df-subtle text-sm font-medium">{{ i18n.t('details.loadingVideo') }}</p>
                   </div>
                 </div>
               }
               <!-- Error state -->
               @if (iframeError()) {
                 <div class="absolute inset-0 flex items-center justify-center bg-black z-20 p-6">
                   <div class="text-center max-w-sm">
                     <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-df-accent/20 flex items-center justify-center border border-df-accent/30">
                       <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8 text-df-accent-text" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                         <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                       </svg>
                     </div>
                     <h3 class="text-df-ink font-bold text-lg mb-2">{{ i18n.t('details.videoError') }}</h3>
                     <p class="text-df-subtle text-sm mb-4">{{ i18n.t('details.serverUnavailableLong') }}</p>
                     <div class="flex flex-col gap-2">
                       @if (hasMoreServers()) {
                         <button (click)="tryNextServer()" class="bg-df-accent hover:bg-df-accent-dark text-white font-bold py-2.5 px-6 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2">
                           <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                             <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                           </svg>
                           {{ i18n.t('details.tryOtherServer') }}
                         </button>
                       }
                       <a [href]="hackstorePostUrl()" target="_blank" class="bg-df-ink/10 hover:bg-df-ink/20 text-df-ink text-sm font-bold py-2.5 px-6 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2">
                         <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                           <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                         </svg>
                         {{ i18n.t('details.viewOriginal') }}
                       </a>
                     </div>
                   </div>
                 </div>
               }
               @if (playerActivated() && playerUrl()) {
                 <iframe [src]="playerUrl()! | safe:'resourceUrl'" class="w-full h-full border-none" allowfullscreen
                   dfIframeLoader
                   [dfPlaybackPosition]="bookmarkTarget()"
                   (loadError)="onIframeError()"
                   (loadTimeout)="onIframeTimeout()"
                   (loadSuccess)="onIframeSuccess()"></iframe>
               } @else if (!playerActivated() && !iframeLoading() && !iframeError()) {
                 <div class="absolute inset-0 flex items-center justify-center bg-black cursor-pointer group z-30" (click)="activatePlayer()">
                   @if (movie()?.images?.backdrop) {
                     <img [src]="movie() | wpImage:'backdrop'" alt="backdrop" (error)="onImageError($event)" class="absolute inset-0 w-full h-full object-cover opacity-30 blur-sm" />
                   }
                   <div class="relative z-50 w-20 h-20 rounded-full bg-df-accent flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                     <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-df-ink ml-2" fill="currentColor" viewBox="0 0 24 24">
                       <path d="M8 5v14l11-7z"></path>
                     </svg>
                   </div>
                 </div>
               }

             }

             <!-- Botón flotante "¿No funciona?" -->
             <div class="absolute bottom-20 right-3 md:bottom-24 md:right-8 z-50">
                @if (!showHelperPanel()) {
                  <button (click)="showHelperPanel.set(true)" [attr.aria-label]="i18n.t('details.problemsVideo')"
                          class="bg-black/60 hover:bg-df-accent hover:text-white text-df-ink text-[10px] md:text-xs font-bold px-3 py-2.5 md:px-4 rounded-full border border-df-ink/20 backdrop-blur-md cursor-pointer transition-all shadow-lg flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span class="hidden sm:inline">{{ i18n.t('details.problemsVideo') }}</span>
                  </button>
                } @else {
                  <!-- Panel de ayuda expandido -->
                  <div class="bg-black/95 backdrop-blur-xl rounded-2xl border border-df-ink/10 p-4 shadow-2xl w-64 animate-fade-in border-b-4 border-b-df-accent">
                    <div class="flex items-center justify-between mb-3">
                      <p class="text-df-ink font-bold text-sm">{{ i18n.t('details.problemsWatching') }}</p>
                      <button (click)="showHelperPanel.set(false)" class="text-df-subtle hover:text-df-ink cursor-pointer">
                        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                    <div class="flex flex-col gap-2">
                      @if (allEmbeds().length > 1) {
                        <button (click)="tryNextServer(); showHelperPanel.set(false)"
                                class="w-full flex items-center gap-2 bg-df-ink/10 hover:bg-df-accent hover:text-white text-df-ink text-xs font-bold py-2.5 px-3 rounded-lg transition-all cursor-pointer border border-df-ink/5">
                          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          {{ i18n.t('details.tryOtherServer') }}
                        </button>
                      }
                      <a [href]="hackstorePostUrl()" target="_blank"
                         class="w-full flex items-center gap-2 bg-df-ink/10 hover:bg-df-ink/20 text-df-ink text-xs font-bold py-2.5 px-3 rounded-lg transition-all cursor-pointer border border-df-ink/5">
                        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-df-info" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                        </svg>
                        {{ i18n.t('details.viewOriginal') }}
                      </a>
                    </div>
                  </div>
                }
              </div>
          </div>

          <!-- Selector de servidores: barra inferior en móvil, cápsula flotante en escritorio -->
          <div class="relative pointer-fine:absolute pointer-fine:bottom-6 pointer-fine:left-1/2 pointer-fine:-translate-x-1/2 z-50 shrink-0 w-full pointer-fine:w-auto pointer-fine:max-w-fit px-3 py-2 bg-black pointer-fine:p-0 pointer-fine:bg-transparent">
            <div class="bg-df-surface/90 backdrop-blur-xl border border-df-ink/10 px-3 md:px-4 py-2.5 md:py-3 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center gap-3 overflow-hidden">
              <span class="hidden md:block text-[10px] font-black text-df-subtle uppercase tracking-widest border-r border-df-ink/10 pr-3 mr-1">{{ i18n.t('details.servers') }}</span>
              <div class="flex overflow-x-auto hide-scrollbar gap-2 w-full md:w-auto max-w-full md:max-w-4xl snap-x">
                @for (embed of allEmbeds(); track $index) {
                  <button (click)="$event.stopPropagation(); changeTheaterServer($index)"
                          [class.bg-df-accent]="selectedEmbedIndex() === $index"
                          [class.text-white]="selectedEmbedIndex() === $index"
                          [class.shadow-df-glow]="selectedEmbedIndex() === $index"
                          [class.scale-105]="selectedEmbedIndex() === $index"
                          [class.border-df-accent]="selectedEmbedIndex() === $index"
                          [class.bg-df-ink/5]="selectedEmbedIndex() !== $index"
                          [class.text-df-subtle]="selectedEmbedIndex() !== $index"
                          [class.border-df-ink/10]="selectedEmbedIndex() !== $index"
                          class="shrink-0 snap-start whitespace-nowrap px-4 py-2 rounded-xl text-[10px] md:text-xs font-black transition-all border cursor-pointer hover:bg-df-ink/10 active:scale-95">
                    {{ embed.server || i18n.t('details.serverFallback', { n: $index + 1 }) }} ({{ embed.lang }})
                  </button>
                }
              </div>
            </div>
          </div>
        </div>
        }
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterModule, WpImagePipe, BadgeComponent, SafePipe, FormsModule, MediaUrlPipe, IframeLoaderDirective, PosterPlaceholderComponent, PlaybackPositionDirective, PlaybackBookmarkComponent]
})
export class MovieDetailsComponent {
  typeSlug = input.required<string>();
  slug = input.required<string>();

  public readonly i18n = inject(I18nService);
  private wpService = inject(WpMediaService);
  private lamovieService = inject(LamovieService);
  private location = inject(Location);
  public myListService = inject(MyListService);
  public watchHistoryService = inject(WatchHistoryService);
  public episodeProgress = inject(EpisodeProgressService);
  private titleService = inject(Title);
  private metaService = inject(Meta);
  private sanitizer = inject(DomSanitizer);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly playbackPositions = inject(PlaybackPositionService);
  private readonly previewRequest = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  readonly formatTime = formatPlaybackTime;
  private lastTrailerRequest = '';
  private lastResetMediaId: string | number = '';
  private lastHandledEmbedUrl = '';

  private stateMedia = history.state.media as ApiMedia | undefined;

  activeTab = signal<'REPRODUCIR' | 'DESCARGAS' | 'REPARTO' | 'SIMILARES' | 'EPISODIOS' | 'GALERÍA' | 'TRAILER'>(
    (this.stateMedia?.type === 'tvshows' || this.stateMedia?.type === 'animes') ? 'EPISODIOS' : 'REPRODUCIR'
  );
  selectedEmbedIndex = signal<number>(0);
  isTheaterMode = signal(false);
  posterFailed = signal(false);
  showHelperPanel = signal(false);
  lightboxIndex = signal<number | null>(null);
  shareCopied = signal(false);
  showTrailerPlayer = signal(false);

  selectedSeason = signal<string>('1');
  selectedEpisodeId = signal<string | number | undefined>(undefined);

  @ViewChild(IframeLoaderDirective) loader?: IframeLoaderDirective;

  // Iframe error handling state
  iframeError = signal(false);
  iframeLoading = signal(false);
  playerActivated = signal(false);


  mediaState = toSignal(
    combineLatest([toObservable(this.typeSlug), toObservable(this.slug)]).pipe(
      debounceTime(100),
      switchMap(([currentTypeSlug, currentSlug]) => {
         let postType = 'movies';
         if (currentTypeSlug === 'series') postType = 'tvshows';
         else if (currentTypeSlug === 'animes') postType = 'animes';

         // Carga ultra rápida si la tarjeta trae el media en state, checando equivalencia
         if (this.stateMedia && this.stateMedia.slug === currentSlug) {
           return of({ data: this.stateMedia, error: false });
         }

         return this.wpService.getMediaBySlug(currentSlug, postType).pipe(
           map(res => ({ data: res, error: false })),
           catchError(() => of({ data: null, error: true }))
         );
      }),
      distinctUntilChanged((prev, curr) => prev?.data?._id === curr?.data?._id)
    )
  );

  movie = computed(() => this.mediaState()?.data || null);
  private readonly failedArtwork = signal<ReadonlySet<string>>(new Set());
  readonly artwork = computed(() => responsiveArtwork(this.movie(), this.failedArtwork()));
  readonly trailerId = computed(() => youtubeTrailerId(this.movie()?.trailer));
  readonly bookmarkTarget = computed<PlaybackTarget | null>(() => {
    const media = this.movie();
    if (!media) return null;
    if (['tvshows', 'series', 'animes', 'anime'].includes(media.type)) {
      const ep = this.selectedEpisode();
      if (!ep) return null;
      return { mediaId: media._id, episodeId: ep._id, season: Number(ep.season_number), episode: Number(ep.episode_number), title: ep.title };
    }
    return { mediaId: media._id, title: media.title };
  });
  readonly movieResume = computed(() => {
    const item = this.bookmarkTarget();
    const position = item && item.episodeId == null ? this.playbackPositions.get(item) : undefined;
    return position && !position.completed && position.seconds > 0 ? position : undefined;
  });

  onArtworkError(source: string): void {
    this.failedArtwork.update(previous => new Set([...previous, source]));
  }


  playMedia() {
    if (this.movie()?.type === 'tvshows' || this.movie()?.type === 'animes') {
      this.activeTab.set('EPISODIOS');
      // Asegurarse de que el scroll baje hacia la sección de episodios de forma fluida
      window.scrollTo({ top: window.innerHeight * 0.65, behavior: 'smooth' });
    } else {
      this.activatePlayer();
      this.isTheaterMode.set(true);
    }
  }

  /** Explicit episode selection; opening a player does not mark the episode as finished. */
  playEpisode(ep: ApiEpisode): void {
    if (!this.movie()) return;
    this.resetPlayerState();
    this.selectedEpisodeId.set(ep._id);
    this.activeTab.set('REPRODUCIR');
    this.isTheaterMode.set(true);
  }

  episodeBookmark(ep: ApiEpisode) {
    const movie = this.movie();
    if (!movie) return undefined;
    return this.playbackPositions.get({ mediaId: movie._id, episodeId: ep._id, title: ep.title });
  }

  isEpisodeWatched(ep: ApiEpisode): boolean {
    const saved = this.episodeBookmark(ep);
    if (saved) return saved.completed || (saved.duration > 0 && saved.seconds / saved.duration >= 0.9);
    return this.episodeProgress.isWatched(this.movie()!._id, ep._id);
  }

  episodePercent(ep: ApiEpisode): number {
    const saved = this.episodeBookmark(ep);
    if (saved && saved.duration > 0) return Math.min(100, Math.round(saved.seconds / saved.duration * 100));
    return saved ? 0 : this.episodeProgress.getProgressPercent(this.movie()!._id, ep._id);
  }

  /** Prefer an actual saved checkpoint, while keeping legacy episode history readable. */
  lastWatchedEpisode = computed(() => {
    const mv = this.movie();
    if (!mv || !['tvshows', 'series', 'animes', 'anime'].includes(mv.type)) return undefined;
    const saved = this.playbackPositions.latest(mv._id);
    if (saved?.episodeId != null) {
      return { episodeId: saved.episodeId, seasonNumber: saved.season ?? 1, episodeNumber: saved.episode ?? 1,
        title: saved.title, progressSeconds: saved.seconds };
    }
    return this.episodeProgress.getLastWatchedEpisode(mv._id);
  });

  resumeLastEpisode(): void {
    const last = this.lastWatchedEpisode();
    if (!last) return;
    this.resetPlayerState();
    this.selectedSeason.set(String(last.seasonNumber));
    this.selectedEpisodeId.set(last.episodeId);
    this.activeTab.set('REPRODUCIR');
    this.isTheaterMode.set(true);
  }

  /** Comparte la película usando Web Share API o fallback a clipboard */
  shareMovie(): void {
    const mv = this.movie();
    if (!mv) return;
    const url = window.location.href;
    const text = this.i18n.t('details.shareText', { title: mv.title });
    if (navigator.share) {
      navigator.share({ title: mv.title, text, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url).then(() => {
        this.shareCopied.set(true);
        setTimeout(() => this.shareCopied.set(false), 2500);
      });
    }
  }

  tryNextServer(): void {
    const embeds = this.allEmbeds();
    const total = embeds.length;
    if (total > 0) {
      if (total > 1) {
        this.selectedEmbedIndex.set((this.selectedEmbedIndex() + 1) % total);
      }
      this.resetPlayerState();
    }
  }

  /** Called when user explicitly selects a server in Theater mode */
  changeTheaterServer(index: number): void {
    this.selectedEmbedIndex.set(index);
    this.resetPlayerState();
    // (We intentionally DO NOT re-activate automatically.
    // The user must click the explicit play button in the backdrop to prevent accidental loads)
  }

  private resetPlayerState(): void {
    this.iframeError.set(false);
    this.iframeLoading.set(false);
    this.playerActivated.set(false);
    this.lastHandledEmbedUrl = '';
    this.loader?.reset();
  }

  /** Called when iframe reports a load error */
  onIframeError(): void {
    this.iframeError.set(true);
    this.iframeLoading.set(false);
  }

  /** Called when iframe load times out */
  onIframeTimeout(): void {
    this.iframeError.set(true);
    this.iframeLoading.set(false);
  }

  /** Activates the player - only called when user explicitly taps the play button */
  activatePlayer(): void {
    this.iframeError.set(false);
    this.iframeLoading.set(true);
    this.playerActivated.set(true);
    this.lastHandledEmbedUrl = '';
  }

  /** Manually trigger error state - DESTROYS the iframe to free mobile resources */
  triggerManualError(): void {
    this.playerActivated.set(false);
    this.iframeError.set(false);
    this.iframeLoading.set(false);
    this.lastHandledEmbedUrl = '';
  }

  /** Called when iframe loads successfully */
  onIframeSuccess(): void {
    this.iframeError.set(false);
    this.iframeLoading.set(false);
  }

  /** Computed: whether there are more servers to try */
  hasMoreServers = computed(() => {
    return this.allEmbeds().length > 1;
  });

  activeMediaId = computed(() => {
    const rootId = this.movie()?._id;
    if (!rootId) return undefined;
    const isSeries = this.movie()?.type === 'tvshows' || this.movie()?.type === 'animes';
    return isSeries ? this.selectedEpisodeId() : rootId;
  });

  playersState = toSignal(
    toObservable(this.activeMediaId).pipe(
      distinctUntilChanged(),
      filter(activeId => !!activeId),
      switchMap(currentId => concat(
        of({ embeds: [], downloads: [] }),
        this.wpService.getMoviePlayers(currentId!).pipe(
          catchError(() => of({ embeds: [], downloads: [] }))
        )
      ))
    ), { initialValue: { embeds: [], downloads: [] } }
  );

  downloadsState = toSignal(
    toObservable(this.activeMediaId).pipe(
      distinctUntilChanged(),
      filter(activeId => !!activeId),
      switchMap(currentId => concat(
        of([]),
        this.wpService.getMovieDownloads(currentId!).pipe(
          catchError(() => of([]))
        )
      ))
    ), { initialValue: [] }
  );

  episodesResponse = toSignal(
    combineLatest([toObservable(this.movie), toObservable(this.selectedSeason)]).pipe(
      filter(([m]) => m?.type === 'tvshows' || m?.type === 'animes'),
      distinctUntilChanged((prev, curr) => prev[0]?._id === curr[0]?._id && prev[1] === curr[1]),
      switchMap(([currentMovie, season]) => this.wpService.getTvShowEpisodes(currentMovie!._id, season).pipe(
        catchError(() => of(undefined))
      ))
    ), { initialValue: undefined }
  );

  castState = toSignal(
    toObservable(this.movie).pipe(
      filter(m => !!m),
      distinctUntilChanged((prev, curr) => prev?._id === curr?._id),
      switchMap(currentMovie => this.wpService.getMovieCast(currentMovie!._id, currentMovie!.type || 'movies').pipe(catchError(() => of([]))))
    ), { initialValue: [] }
  );

  relatedState = toSignal(
    toObservable(this.movie).pipe(
      filter(m => !!m),
      distinctUntilChanged((prev, curr) => prev?._id === curr?._id),
      switchMap(currentMovie => this.wpService.getRelatedMedia(currentMovie!._id).pipe(catchError(() => of([]))))
    ), { initialValue: [] }
  );

  selectedEpisode = computed(() => {
    const episodeId = this.selectedEpisodeId();
    if (!episodeId) return undefined;
    return this.episodesResponse()?.posts?.find((ep) => String(ep._id) === String(episodeId) && String(ep.season_number) === this.selectedSeason());
  });

  /**
   * Ficha + episodio que se está reproduciendo, listo para consultar LaMovie.
   * La clave evita volver a pedir los mismos embeds.
   */
  private playbackTarget = computed(() => {
    const media = this.movie();
    if (!media) return null;

    const isSeries =
      media.type === 'tvshows' || media.type === 'animes' || media.type === 'series';
    const episode = isSeries ? this.selectedEpisode() : undefined;

    if (isSeries && !episode) return null;

    return {
      key: `${media._id}|${episode?._id ?? ''}`,
      media,
      episode,
    };
  });

  /** Embeds internos de LaMovie (se suman a los de hackstore). */
  lamovieEmbeds = toSignal(
    toObservable(this.playbackTarget).pipe(
      distinctUntilChanged((prev, curr) => prev?.key === curr?.key),
      switchMap((target) =>
        target ? this.lamovieService.getEmbeds(target.media, target.episode) : of([]),
      ),
    ),
    { initialValue: [] as ApiEmbed[] },
  );

  /** Lista combinada de servidores: hackstore + LaMovie. */
  allEmbeds = computed(() => [...this.playersState().embeds, ...this.lamovieEmbeds()]);

  groupedDownloads = computed(() => {
    const downloads = this.downloadsState();
    if (!downloads) return [];

    const groups = new Map<string, any>();
    for (const dl of downloads) {
      if (!groups.has(dl.quality)) {
        groups.set(dl.quality, {
          quality: dl.quality,
          format: dl.format || 'MKV',
          size: dl.size || '--',
          resolution: dl.resolution || '--',
          links: []
        });
      }
      groups.get(dl.quality)!.links.push(dl);
    }
    return Array.from(groups.values());
  });

  hasError = computed(() => this.mediaState()?.error === true);
  loadingOrPending = computed(() => this.mediaState() === undefined && !this.hasError());

  currentEmbed = computed(() => {
    const embeds = this.allEmbeds();
    if (!embeds || embeds.length === 0) return null;
    return embeds[this.selectedEmbedIndex()] || embeds[0];
  });

  playerUrl = computed(() => {
    if (this.activeTab() !== 'REPRODUCIR') return null;
    if (!this.playerActivated()) return null;
    return this.currentEmbed()?.url || null;
  });

  getYear = computed(() => {
    const mv = this.movie();
    if (mv?.years && mv.years.length > 0) {
      if (mv.release_date) {
        return new Date(mv.release_date).getFullYear().toString();
      }
    }
    return mv?.release_date ? parseInt(mv.release_date).toString() : null;
  });

  getQuality = computed(() => {
    return this.movie()?.quality?.length ? 'HD' : null;
  });

  hackstorePostUrl = computed(() => {
     const mv = this.movie();
     if (!mv) return 'https://hackstore.mx/';
     let cat = 'peliculas';
     if (mv.type === 'tvshows' || mv.type === 'series') cat = 'series';
     else if (mv.type === 'animes') cat = 'animes';
     return `https://hackstore.mx/${cat}/${mv.slug}`;
  });

  // Galería: parsear el campo gallery (rutas TMDB separadas por saltos de línea)
  galleryImages = computed(() => {
    const raw = this.movie()?.gallery;
    if (!raw) return [];
    return raw.split('\n').map((p: string) => p.trim()).filter((p: string) => p.length > 0);
  });

  trailerUrl = computed(() => {
    const id = this.trailerId();
    if (!id) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=${this.showTrailerPlayer() ? '1' : '0'}`);
  });

  openTrailer(): void {
    this.resetPlayerState();
    this.showTrailerPlayer.set(false);
    this.activeTab.set('TRAILER');
    this.scrollToTabs();
  }

  scrollToTabs() {
    // Buscar la sección de tabs por su contenedor
    const element = document.getElementById('media-details-tabs');
    if (element) {
      element.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    }
  }

  constructor() {
    // Efecto para resetear estado del iframe cuando cambia el embed seleccionado
    // Solo actúa si el player ya fue activado por el usuario (Click-to-Play)
    effect(() => {
      const url = this.currentEmbed()?.url;
      const isActive = this.playerActivated();
      if (url && isActive && url !== this.lastHandledEmbedUrl) {
        this.lastHandledEmbedUrl = url;
        untracked(() => {
          this.iframeError.set(false);
          this.iframeLoading.set(true);
        });
        this.loader?.reset();
      }
    });

    // Efecto para SEO, Historial y Reset de Estado
    effect(() => {
      const currentMovie = this.movie();
      if (currentMovie) {
        // Actualizar META/SEO nativo
        this.titleService.setTitle(this.i18n.t('details.documentTitle', { title: currentMovie.title }));
        this.metaService.updateTag({ name: 'description', content: currentMovie.overview || this.i18n.t('details.metaDescription') });
        this.metaService.updateTag({ property: 'og:title', content: currentMovie.title });
        this.metaService.updateTag({ property: 'og:description', content: currentMovie.overview || '' });
        if (currentMovie.images?.poster) {
           this.metaService.updateTag({ property: 'og:image', content: `https://hackstore.mx${currentMovie.images.poster}` });
        }

        // Registrar visita (limpio)
        this.wpService.registerHit(currentMovie._id, currentMovie.type).pipe(take(1)).subscribe();
        this.watchHistoryService.addToHistory(currentMovie);

        // Reset state on movie change (como cuando se navega desde Similares)
        // Solo si la ID es diferente a la última manejada
        if (currentMovie._id !== this.lastResetMediaId) {
          this.lastResetMediaId = currentMovie._id;
          untracked(() => {
            this.posterFailed.set(false);
            this.resetPlayerState();
            this.activeTab.set((currentMovie.type === 'tvshows' || currentMovie.type === 'animes') ? 'EPISODIOS' : 'REPRODUCIR');
            this.selectedEpisodeId.set(undefined);
            this.selectedSeason.set('1');
            this.selectedEmbedIndex.set(0);
            this.isTheaterMode.set(false);
            this.showHelperPanel.set(false);
            this.showTrailerPlayer.set(false);

            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          });
        }
      }
    });

    effect(() => {
      const movie = this.movie();
      const requested = this.previewRequest().get('preview') === 'trailer';
      if (!requested || !movie || !this.trailerId()) {
        this.lastTrailerRequest = '';
        return;
      }
      const key = String(movie._id);
      if (key === this.lastTrailerRequest) return;
      this.lastTrailerRequest = key;
      untracked(() => {
        this.activeTab.set('TRAILER');
        this.showTrailerPlayer.set(false);
        afterNextRender(() => this.scrollToTabs(), { injector: this.injector });
      });
    });
  }

  goBack() {
    this.location.back();
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 300'%3E%3Crect width='200' height='300' fill='%231a1a1a'/%3E%3Cpath d='M80 135h40v30H80z' fill='%23333'/%3E%3Ccircle cx='100' cy='120' r='12' fill='%23333'/%3E%3Ctext x='100' y='200' font-family='sans-serif' font-size='11' fill='%23555' text-anchor='middle'%3ESin imagen%3C/text%3E%3C/svg%3E`;
  }
}
