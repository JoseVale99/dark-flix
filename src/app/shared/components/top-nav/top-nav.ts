import { ChangeDetectionStrategy, Component, signal, inject, ElementRef, ViewChild, effect, DestroyRef, PLATFORM_ID, HostListener } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, filter } from 'rxjs/operators';
import { WpMediaService } from '@services/wp-media';
import { SearchHistoryService } from '@services/search-history';
import { ProfileService } from '@services/profile';
import { profileAvatarUrl } from '@core/models/profile-icons';
import { GithubStarsComponent } from '@shared/components/github-stars/github-stars';
import { I18nService } from '@core/i18n/i18n.service';
import { MediaNavigationService } from '@services/media-navigation';
import { BrandLogoComponent } from '@shared/components/brand-logo/brand-logo';
import { ThemeSwitcherComponent } from '@shared/components/theme-switcher/theme-switcher';
import { LanguageSwitcherComponent } from '@shared/components/language-switcher/language-switcher';
import { MediaCardComponent } from '@shared/components/media-card/media-card';
import { ApiMedia } from '@models';

@Component({
  selector: 'df-top-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, FormsModule, LanguageSwitcherComponent, ThemeSwitcherComponent, MediaCardComponent, BrandLogoComponent, GithubStarsComponent],
  template: `
    <nav class="fixed top-0 left-0 right-0 z-100 transition-all duration-300 df-nav-shadow"
         [class.bg-df-surface]="isScrolled() || isSearchActive()"
         [class.shadow-lg]="isScrolled() || isSearchActive()"
         [class.py-4]="!isScrolled() && !isSearchActive()"
         [class.py-2]="isScrolled() || isSearchActive()"
         [class.bg-linear-to-b]="!isScrolled() && !isSearchActive()"
         [class.from-df-background]="!isScrolled() && !isSearchActive()"
         [class.to-transparent]="!isScrolled() && !isSearchActive()">

      <div class="df-shell flex items-center justify-between">

        <!-- Logo -->
        <a routerLink="/" class="flex flex-col select-none cursor-pointer group">
          <df-brand-logo variant="navigation" class="w-25 sm:w-32 lg:w-40" />
        </a>

        <!-- Desktop Global Navigation -->
        <div class="hidden lg:flex items-center gap-3 xl:gap-7 ml-4 flex-1 text-sm font-medium text-df-subtle">
           <a routerLink="/" routerLinkActive="font-bold text-df-ink drop-shadow-md" [routerLinkActiveOptions]="{exact: true}" class="hover:text-df-ink transition-all cursor-pointer">{{ i18n.t('nav.home') }}</a>
          <a routerLink="/series" routerLinkActive="font-bold text-df-ink drop-shadow-md" class="hover:text-df-ink transition-all cursor-pointer">{{ i18n.t('nav.series') }}</a>
          <a routerLink="/movies" routerLinkActive="font-bold text-df-ink drop-shadow-md" class="hover:text-df-ink transition-all cursor-pointer">{{ i18n.t('nav.movies') }}</a>
          <a routerLink="/animes" routerLinkActive="font-bold text-df-ink drop-shadow-md" class="hover:text-df-ink transition-all cursor-pointer">{{ i18n.t('nav.animes') }}</a>
          <a routerLink="/mi-lista" routerLinkActive="font-bold text-df-ink drop-shadow-md" class="hover:text-df-ink transition-all cursor-pointer">{{ i18n.t('nav.myList') }}</a>
        </div>

        <!-- Right Side: Search & Profile -->
        <div class="flex items-center gap-1.5 sm:gap-3 lg:gap-2 xl:gap-4 ml-auto relative">

          <df-github-stars class="hidden lg:block shrink-0" />
          <df-language-switcher class="shrink-0" />
          <df-theme-switcher class="shrink-0" />

          <!-- Lupa Trigger (Botón de Búsqueda Fijo) -->
          <button #searchTrigger type="button" (click)="toggleSearch()" [attr.aria-label]="i18n.t('nav.search')" class="flex items-center justify-center rounded-lg size-8 sm:size-10 hover:bg-df-ink/10 focus-visible:outline-2 focus-visible:outline-df-accent transition-colors">
               <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
                    fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor"
                    class="w-6 h-6 md:w-7 md:h-7 text-df-ink cursor-pointer hover:text-df-accent-text transition-colors drop-shadow-md hover:scale-110">
                 <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
               </svg>
          </button>

          <!-- Avatar del Perfil Activo -->
          @if (profileService.activeProfile(); as profile) {
            <div #profileMenuRoot class="relative">
              <button #profileMenuTrigger type="button" [attr.aria-label]="i18n.t('nav.activeProfile')" [attr.aria-expanded]="profileMenuOpen()" (click)="profileMenuOpen.update(v => !v)"
                      class="size-8 sm:size-9 rounded-lg flex items-center justify-center cursor-pointer border-2 border-transparent hover:border-df-ink transition-all"
                      [style.background-color]="profile.color + '33'">
                <img [src]="avatarUrl(profile.avatar)" alt="" class="w-full h-full object-contain" width="96" height="96">
              </button>

              @if (profileMenuOpen()) {
                <div class="absolute right-0 top-12 bg-df-surface border border-df-ink/10 rounded-xl shadow-2xl w-48 py-2 z-50 motion-safe:animate-df-enter">
                  <div class="px-4 py-2 border-b border-df-ink/10 mb-1">
                    <p class="text-df-ink font-bold text-sm">{{ profile.name }}</p>
                    <p class="text-df-subtle text-xs">{{ i18n.t('nav.activeProfile') }}</p>
                  </div>
                  <button (click)="changeProfile()" class="w-full flex items-center gap-3 px-4 py-2.5 text-df-ink/85 hover:text-df-ink hover:bg-df-ink/5 text-sm transition-colors cursor-pointer">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {{ i18n.t('nav.changeProfile') }}
                  </button>
                </div>
              }
            </div>
          }
        </div>

      </div>
    </nav>

    <!-- FULL SCREEN BLUR SEARCH OVERLAY -->
    @if (isSearchActive()) {
      <div class="fixed inset-0 z-100 bg-df-background/95 backdrop-blur-3xl flex flex-col pt-12 md:pt-20 px-4 md:px-24 text-df-ink animate-fade-in overflow-hidden">

        <!-- Controles Superiores del Modal -->
        <div class="flex justify-between items-center mb-6">
           <h2 class="text-df-accent-text font-semibold tracking-tight text-xl md:text-2xl">{{ i18n.t('nav.globalSearch') }}</h2>
           <button type="button" [attr.aria-label]="i18n.t('search.close')" (click)="closeSearchAndFocus()" class="bg-df-ink/5 hover:bg-df-accent hover:text-white transition-colors rounded-full p-2 md:p-3 border border-df-ink/10 hover:scale-110 hover:border-df-accent cursor-pointer shadow-xl">
             <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 md:w-8 md:h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
               <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
             </svg>
           </button>
        </div>

        <!-- Input Gigante -->
        <div class="relative w-full max-w-5xl mx-auto">
          <input #searchInput
                 type="text"
                 [(ngModel)]="searchQuery"
                 (ngModelChange)="onSearchInput($event)"
                 (keydown.enter)="handleEnterSearch()"
                 [placeholder]="i18n.t('search.placeholder')"
                 class="w-full bg-transparent border-b-2 border-df-ink/20 focus:border-df-accent text-df-ink text-lg sm:text-2xl md:text-4xl outline-none py-4 md:py-6 font-semibold placeholder-df-subtle transition-colors">

          @if (isSearching()) {
            <div class="absolute right-4 bottom-6 animate-spin rounded-full h-8 w-8 border-t-4 border-df-accent border-r-transparent"></div>
          }
        </div>

          <!-- Búsquedas Recientes (solo si el campo está vacío) -->
          @if (!searchQuery() && searchHistoryService.history().length > 0) {
            <div class="w-full max-w-5xl mx-auto mt-6">
              <div class="flex items-center justify-between mb-3">
                <span class="text-df-subtle text-xs font-bold uppercase tracking-widest">{{ i18n.t('search.recent') }}</span>
                <button (click)="searchHistoryService.clear()" class="text-df-subtle hover:text-df-ink text-xs transition-colors cursor-pointer">{{ i18n.t('search.clear') }}</button>
              </div>
              <div class="flex flex-wrap gap-2">
                @for (q of searchHistoryService.history(); track q) {
                  <button (click)="onSearchInput(q)"
                          class="flex items-center gap-2 bg-df-ink/5 hover:bg-df-ink/15 border border-df-ink/10 text-df-ink/85 text-sm font-medium px-4 py-2 rounded-full transition-all cursor-pointer group">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-df-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {{ q }}
                    <span (click)="$event.stopPropagation(); searchHistoryService.remove(q)"
                          class="ml-1 text-df-subtle group-hover:text-df-ink/85 transition-colors">✕</span>
                  </button>
                }
              </div>
            </div>
          }

          <!-- Resultados en Modal -->
        <div class="flex-1 mt-8 w-full max-w-7xl mx-auto overflow-y-auto overscroll-contain hide-scrollbar pb-32">
          @if (searchQuery() && !isSearching() && searchResults().length === 0) {
            <div class="flex flex-col items-center justify-center mt-20 text-df-muted">
               <p class="text-xl md:text-3xl font-bold">{{ i18n.t('search.noResultsFor', { query: searchQuery() }) }}</p>
               <p class="mt-2 text-sm md:text-base font-medium">{{ i18n.t('search.tryOtherWords') }}</p>
            </div>
          } @else if (searchResults().length > 0) {
            <div class="flex items-center gap-2 mb-6 text-df-subtle font-medium px-2">
               <div class="w-6 h-1 bg-df-accent rounded-full"></div>
               <span class="tracking-widest uppercase text-xs mx-auto md:text-sm">{{ i18n.t('search.exploring', { total: searchTotal() }) }}</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6 px-2">
              @for (res of searchResults(); track res._id) {
                <df-media-card [media]="res"
                               (selected)="onResultSelected($event)"
                               class="block animate-fade-in" />
              }
            </div>

            @if (hasMore()) {
              <div class="flex justify-center mt-8 px-2">
                <button (click)="loadMore()"
                        [disabled]="isSearching()"
                        class="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-df-ink/5 hover:bg-df-accent
                               border border-df-ink/10 hover:border-df-accent text-df-ink text-xs md:text-sm font-bold
                               uppercase tracking-wider shadow-lg transition-all cursor-pointer
                               disabled:opacity-60 disabled:cursor-wait active:scale-[0.98]">
                  @if (isSearching()) {
                    <span class="animate-spin rounded-full h-4 w-4 border-2 border-df-ink/30 border-t-white"></span>
                    {{ i18n.t('search.loadingMore') }}
                  } @else {
                    {{ i18n.t('search.loadMore') }}
                  }
                </button>
              </div>
            }
          }
        </div>
      </div>
    }
  `
})
export class TopNavComponent {
  private router = inject(Router);
  private wpService = inject(WpMediaService);
  private mediaNavigation = inject(MediaNavigationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  public readonly i18n = inject(I18nService);

  private readonly pageSize = 18;
  private searchRequestId = 0;
  private activeQuery = '';

  isScrolled = signal(false);
  isSearchActive = signal(false);
  searchQuery = signal('');
  isSearching = signal(false);
  searchResults = signal<ApiMedia[]>([]);
  searchTotal = signal(0);
  hasMore = signal(false);
  private searchPage = signal(1);

  @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;
  @ViewChild('searchTrigger') private searchTrigger?: ElementRef<HTMLButtonElement>;

  public readonly searchHistoryService = inject(SearchHistoryService);
  public readonly profileService = inject(ProfileService);

  profileMenuOpen = signal(false);
  @ViewChild('profileMenuRoot') private profileMenuRoot?: ElementRef<HTMLElement>;
  @ViewChild('profileMenuTrigger') private profileMenuTrigger?: ElementRef<HTMLButtonElement>;

  @HostListener('document:pointerdown', ['$event'])
  closeProfileOnOutside(event: PointerEvent): void {
    if (this.profileMenuOpen() && !this.profileMenuRoot?.nativeElement.contains(event.target as Node)) {
      this.profileMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  closeProfileOnEscape(): void {
    if (this.isSearchActive()) { this.closeSearchAndFocus(); return; }
    if (!this.profileMenuOpen()) return;
    this.profileMenuOpen.set(false);
    this.profileMenuTrigger?.nativeElement.focus();
  }

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const updateScroll = () => this.isScrolled.set(window.scrollY > 0);
      updateScroll();
      window.addEventListener('scroll', updateScroll, { passive: true });
      this.destroyRef.onDestroy(() => window.removeEventListener('scroll', updateScroll));
    }

    // Bloquea el scroll del documento mientras el overlay está abierto
    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId)) return;
      const active = this.isSearchActive();
      const previous = document.body.style.overflow;
      document.body.style.overflow = active ? 'hidden' : previous;
      onCleanup(() => {
        document.body.style.overflow = previous;
      });
    });

    // Búsqueda con debounce: cada consulta nueva reinicia la paginación
    toObservable(this.searchQuery).pipe(
      debounceTime(350),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(query => this.startSearch(query));

    // Usamos takeUntilDestroyed para auto-limpiar la memoria del Router sin usar OnDestroy
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntilDestroyed()
    ).subscribe(() => { this.forceHideSearch(); this.profileMenuOpen.set(false); });
  }

  toggleSearch() {
    this.profileMenuOpen.set(false);
    this.isSearchActive.update(v => !v);
    if (this.isSearchActive()) {
      setTimeout(() => this.searchInput.nativeElement.focus(), 100);
    } else {
      this.forceHideSearch();
    }
  }

  onSearchInput(query: string) {
    this.searchQuery.set(query);
  }

  /** Carga la siguiente página de resultados para la consulta activa. */
  loadMore(): void {
    if (this.isSearching() || !this.hasMore() || !this.activeQuery) return;
    this.fetchPage(this.activeQuery, this.searchPage() + 1);
  }

  /** Reinicia el estado y lanza la primera página de una consulta nueva. */
  private startSearch(rawQuery: string): void {
    const query = rawQuery.trim();
    this.activeQuery = query;
    this.searchResults.set([]);
    this.searchTotal.set(0);
    this.hasMore.set(false);
    this.searchPage.set(1);

    if (!query) {
      this.searchRequestId++;
      this.isSearching.set(false);
      return;
    }
    this.fetchPage(query, 1);
  }

  private fetchPage(query: string, page: number): void {
    const requestId = ++this.searchRequestId;
    this.isSearching.set(true);
    this.wpService.searchMedia(query, this.pageSize, page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          if (requestId !== this.searchRequestId) return;
          this.isSearching.set(false);
          this.searchResults.update(prev => {
            const byId = new Map(prev.map(item => [item._id, item] as const));
            for (const item of res.posts) byId.set(item._id, item);
            return [...byId.values()];
          });
          this.searchTotal.set(res.total || this.searchResults().length);
          this.hasMore.set(res.hasMore);
          this.searchPage.set(page);
        },
        error: () => {
          if (requestId !== this.searchRequestId) return;
          this.isSearching.set(false);
          this.hasMore.set(false);
        },
      });
  }

  handleEnterSearch() {
    const q = this.searchQuery().trim();
    if (!q) return;

    this.forceHideSearch();
    this.router.navigate(['/search'], { queryParams: { q } });
  }

  closeSearchAndFocus(): void {
    this.forceHideSearch();
    this.searchTrigger?.nativeElement.focus();
  }

  forceHideSearch() {
    // Guardar la búsqueda en historial si hay resultados
    const q = this.searchQuery().trim();
    if (q.length >= 2 && this.searchResults().length > 0) {
      this.searchHistoryService.add(q);
    }
    this.isSearchActive.set(false);
    this.searchQuery.set('');
    this.isSearching.set(false);
  }

  onResultSelected(media: ApiMedia): void {
    this.forceHideSearch();
    this.router.navigateByUrl(this.mediaNavigation.buildUrl(media), { state: { media } });
  }

  onSearchBlur() {
    setTimeout(() => {
      if (this.searchQuery().trim() === '') {
        this.forceHideSearch();
      }
    }, 200);
  }

  changeProfile(): void {
    this.profileMenuOpen.set(false);
    this.profileService.logout();
    this.router.navigate(['/profiles']);
  }

  readonly avatarUrl = profileAvatarUrl;
}
