import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ThemeService } from '@services/theme';
import { I18nService } from '@core/i18n/i18n.service';

@Component({
  selector: 'df-theme-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="theme.toggle()"
      [attr.aria-label]="i18n.t(theme.theme() === 'dark' ? 'theme.light' : 'theme.dark')"
      [title]="i18n.t(theme.theme() === 'dark' ? 'theme.light' : 'theme.dark')"
      class="size-9 sm:size-10 flex items-center justify-center rounded-full text-df-ink border border-df-border bg-df-surface/80 hover:bg-df-overlay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-df-accent transition-colors cursor-pointer">
      <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        @if (theme.theme() === 'dark') {
          <circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>
        } @else {
          <path d="M20.8 15.4A9 9 0 0 1 8.6 3.2 9 9 0 1 0 20.8 15.4Z"/>
        }
      </svg>
    </button>
  `
})
export class ThemeSwitcherComponent {
  readonly theme = inject(ThemeService);
  readonly i18n = inject(I18nService);
}
