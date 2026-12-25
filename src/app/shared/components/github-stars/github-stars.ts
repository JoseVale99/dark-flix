import { ChangeDetectionStrategy, Component, afterNextRender, computed, inject, input } from '@angular/core';
import { I18nService } from '@core/i18n/i18n.service';
import { GithubStarsService, PROJECT_REPOSITORY } from '@services/github-stars';

@Component({
  selector: 'df-github-stars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a [href]="repository" target="_blank" rel="noopener noreferrer"
       [attr.aria-label]="i18n.t('github.starProject') + (stats.stars() !== null ? ' · ' + stats.stars() + ' ' + i18n.t(stats.stars() === 1 ? 'github.starSingular' : 'github.stars') : '')"
       [title]="i18n.t('github.starProject')"
       class="group flex items-center justify-center text-df-ink transition-colors hover:text-df-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-df-accent"
       [class]="mobile() ? 'flex-col gap-1 text-[10px] font-bold' : 'gap-1.5 rounded-full border border-df-border bg-df-surface hover:bg-df-overlay px-2.5 py-2 text-xs font-semibold'">
      <div class="flex items-center justify-center gap-1.5" [class.h-6]="mobile()">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" [class]="mobile() ? 'size-5' : 'size-4.5'">
          <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.08c-3.13.68-3.8-1.33-3.8-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.73 2.64 1.23 3.28.94.1-.73.39-1.23.71-1.51-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.1-2.98 0 0 .95-.3 3.1 1.16a10.8 10.8 0 0 1 5.65 0c2.15-1.47 3.1-1.16 3.1-1.16.6 1.55.22 2.7.11 2.98.71.79 1.15 1.79 1.15 3.02 0 4.32-2.63 5.28-5.14 5.55.4.35.76 1.03.76 2.08v3.09c0 .3.21.65.77.54A11.25 11.25 0 0 0 12 .75Z"/>
        </svg>
        @if (!mobile()) { <span class="hidden 2xl:inline">GitHub</span> }
        <span class="inline-flex items-center gap-0.5 rounded-full bg-df-ink/5 px-1 py-0.5 text-df-rating tabular-nums">
          <svg viewBox="0 0 24 24" fill="currentColor" class="size-3" aria-hidden="true"><path d="m12 2.6 2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.45l-5.8 3.05 1.1-6.47-4.7-4.58 6.5-.95L12 2.6Z"/></svg>
          @if (stats.stars() !== null) { <span>{{ formattedStars() }}</span> }
          @else if (!mobile()) { <span>{{ i18n.t('github.star') }}</span> }
        </span>
      </div>
      @if (mobile()) { <span>GitHub</span> }
    </a>
  `
})
export class GithubStarsComponent {
  readonly repository = PROJECT_REPOSITORY;
  readonly stats = inject(GithubStarsService);
  readonly i18n = inject(I18nService);
  readonly mobile = input(false);
  readonly formattedStars = computed(() => {
    const stars = this.stats.stars();
    return stars === null ? '' : new Intl.NumberFormat(this.i18n.locale(), {
      notation: stars >= 1000 ? 'compact' : 'standard', maximumFractionDigits: 1
    }).format(stars);
  });

  constructor() {
    afterNextRender(() => this.stats.refresh());
  }
}
