import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MyListService } from '@services/my-list';
import { MediaGridComponent } from '@shared/components/media-grid/media-grid';
import { ApiMedia } from '@models';
import { MediaUrlPipe } from '@shared/pipes/media-url.pipe';
import { I18nService } from '@core/i18n/i18n.service';

@Component({
  selector: 'df-my-list-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MediaGridComponent],
  providers: [MediaUrlPipe],
  template: `
    <div class="df-shell pt-8 md:pt-12 pb-24 min-h-[70vh]">
      <h1 class="df-page-title text-df-ink mb-7 md:mb-9 border-b border-df-ink/10 pb-5 motion-safe:animate-df-enter">
        {{ i18n.t('myList.title') }}
      </h1>

      @if (myListService.list().length === 0) {
        <div class="text-center px-6 py-12 flex flex-col items-center justify-center min-h-[40vh] bg-df-surface rounded-2xl border border-df-ink/10 motion-safe:animate-df-enter">
           <svg xmlns="http://www.w3.org/2000/svg" class="size-16 text-df-muted/60 mb-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
           </svg>
           <h2 class="text-2xl md:text-3xl font-bold text-df-subtle mb-2">{{ i18n.t('myList.emptyTitle') }}</h2>
           <p class="text-df-muted mb-6 max-w-md">{{ i18n.t('myList.emptyDesc') }}</p>
           <button (click)="goHome()" class="bg-df-accent hover:bg-df-accent-dark text-white font-semibold py-3 px-6 rounded-lg transition-colors cursor-pointer flex items-center gap-2">
             {{ i18n.t('myList.explore') }}
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-5 h-5">
               <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
             </svg>
           </button>
        </div>
      } @else {
        <df-media-grid
          [title]="''"
          [mediaItems]="myListService.list()"
          (mediaSelected)="onMediaSelected($event)" />
      }
    </div>
  `
})
export class MyListViewComponent {
  public readonly i18n = inject(I18nService);
  public myListService = inject(MyListService);
  private router = inject(Router);
  private mediaUrlPipe = inject(MediaUrlPipe);

  onMediaSelected(media: ApiMedia) {
    const url = this.mediaUrlPipe.transform(media);
    const segments = url.split('/').filter(s => s !== '');
    this.router.navigate(['/', ...segments], { state: { media } });
  }

  goHome() {
    this.router.navigate(['/']);
  }
}
