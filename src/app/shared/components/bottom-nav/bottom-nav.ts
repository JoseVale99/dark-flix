import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { GithubStarsComponent } from '@shared/components/github-stars/github-stars';
import { I18nService } from '@core/i18n/i18n.service';

@Component({
  selector: 'df-bottom-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, GithubStarsComponent],
  template: `
    <!-- Menú Desplegable (Bottom Sheet) para Categorías -->
    @if (isCategoriesOpen()) {
      <div class="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" (click)="toggleCategories()"></div>
      <div class="fixed bottom-24 left-4 right-4 z-50 bg-df-surface/95 backdrop-blur-xl border border-df-ink/10 rounded-2xl shadow-xl p-2 flex flex-col animate-fade-in origin-bottom lg:hidden">
        <div class="w-12 h-1.5 bg-df-ink/20 rounded-full mx-auto my-3 pointer-events-none"></div>
        <h3 class="text-[10px] font-black text-df-subtle uppercase tracking-widest px-4 mb-2 text-center">{{ i18n.t('nav.collections') }}</h3>
        
        <a routerLink="/series" routerLinkActive="bg-df-ink/10 text-df-accent-text" (click)="toggleCategories()" class="text-df-ink font-bold text-base md:text-lg p-4 hover:bg-df-ink/10 rounded-xl transition-colors flex items-center gap-4">
          <div class="w-10 h-10 rounded-xl bg-df-ink/5 border border-df-ink/10 flex items-center justify-center shrink-0 shadow-inner group-hover:border-df-ink/30 transition-colors">
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 text-df-ink/85"><rect x="2" y="7" width="20" height="15" rx="2" ry="2" /><polyline points="17 2 12 7 7 2" /></svg>
          </div>
          {{ i18n.t('nav.series') }}
        </a>
        <a routerLink="/movies" routerLinkActive="bg-df-ink/10 text-df-accent-text" (click)="toggleCategories()" class="text-df-ink font-bold text-base md:text-lg p-4 hover:bg-df-ink/10 rounded-xl transition-colors flex items-center gap-4">
           <div class="w-10 h-10 rounded-xl bg-df-ink/5 border border-df-ink/10 flex items-center justify-center shrink-0 shadow-inner group-hover:border-df-ink/30 transition-colors">
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 text-df-ink/85"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" /><line x1="7" y1="2" x2="7" y2="22" /><line x1="17" y1="2" x2="17" y2="22" /><line x1="2" y1="12" x2="22" y2="12" /><line x1="2" y1="7" x2="7" y2="7" /><line x1="2" y1="17" x2="7" y2="17" /><line x1="17" y1="17" x2="22" y2="17" /><line x1="17" y1="7" x2="22" y2="7" /></svg>
          </div>
          {{ i18n.t('nav.movies') }}
        </a>
        <a routerLink="/animes" routerLinkActive="bg-df-ink/10 text-df-accent-text" (click)="toggleCategories()" class="text-df-ink font-bold text-base md:text-lg p-4 hover:bg-df-ink/10 rounded-xl transition-colors flex items-center gap-4">
           <div class="w-10 h-10 rounded-xl bg-df-ink/5 border border-df-ink/10 flex items-center justify-center shrink-0 shadow-inner group-hover:border-df-ink/30 transition-colors">
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 text-df-ink/85"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          </div>
          {{ i18n.t('nav.animes') }}
        </a>
      </div>
    }

    <nav class="fixed bottom-0 left-0 right-0 z-50 bg-df-background/98 border-t border-df-ink/5 shadow-lg pt-3 pb-6 px-2 lg:hidden">
      <!-- Five compact items, including project support. -->
      <ul class="flex justify-between items-center text-[10px] font-bold text-df-subtle w-full">
        
        <!-- Tab 1: Inicio -->
        <li class="flex-1">
          <a routerLink="/" routerLinkActive="text-df-accent-text scale-110 drop-shadow-df-glow-sm" [routerLinkActiveOptions]="{exact: true}" class="flex flex-col items-center gap-1 transition-all outline-none focus:outline-none [-webkit-tap-highlight-color:transparent]">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6 mb-0.5"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            <span class="text-[10px]">{{ i18n.t('nav.home') }}</span>
          </a>
        </li>

        <!-- Tab 2: Buscar -->
        <li class="flex-1">
          <a routerLink="/search" routerLinkActive="text-df-accent-text scale-110 drop-shadow-df-glow-sm" class="flex flex-col items-center gap-1 transition-all outline-none focus:outline-none [-webkit-tap-highlight-color:transparent]">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6 mb-0.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <span class="text-[10px]">{{ i18n.t('nav.search') }}</span>
          </a>
        </li>

        <!-- Tab 3: Categorías (Abre Menú) -->
        <li class="flex-1">
          <button (click)="toggleCategories()" 
                  [class.text-df-accent-text]="isCategoriesOpen()"
                  [class.scale-110]="isCategoriesOpen()"
                  [class.drop-shadow-df-glow-sm]="isCategoriesOpen()"
                  class="flex flex-col items-center gap-1 transition-all outline-none focus:outline-none [-webkit-tap-highlight-color:transparent] hover:text-df-ink cursor-pointer w-full">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6 mb-0.5"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
            <span class="text-[10px]">{{ i18n.t('nav.catalog') }}</span>
          </button>
        </li>

        <!-- Tab 4: Mi Lista -->
        <li class="flex-1">
          <a routerLink="/mi-lista" routerLinkActive="text-df-accent-text scale-110 drop-shadow-df-glow-sm" class="flex flex-col items-center gap-1 transition-all outline-none focus:outline-none [-webkit-tap-highlight-color:transparent]">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6 mb-0.5"><path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"/></svg>
            <span class="text-[10px]">{{ i18n.t('nav.myList') }}</span>
          </a>
        </li>

        <li class="flex-1 min-w-0">
          <df-github-stars [mobile]="true" />
        </li>
      </ul>
    </nav>
  `
})
export class BottomNavComponent {
  public readonly i18n = inject(I18nService);
  isCategoriesOpen = signal(false);

  toggleCategories() {
    this.isCategoriesOpen.update(v => !v);
  }
}
