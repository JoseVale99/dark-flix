import { ChangeDetectionStrategy, Component, input, inject } from '@angular/core';
import { BrandLogoComponent } from '@shared/components/brand-logo/brand-logo';
import { I18nService } from '@core/i18n/i18n.service';

@Component({
  selector: 'df-splash-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BrandLogoComponent],
  host: {
    'class': 'block'
  },
  template: `
    <div
      class="fixed inset-0 z-10000 flex flex-col items-center justify-center bg-df-background transition-opacity duration-200 ease-out"
      [class.opacity-0]="isReady()"
      [class.pointer-events-none]="isReady()">

      <!-- One branded entrance, then an inexpensive indicator while navigation is pending. -->
      <div class="flex flex-col items-center gap-6" role="status" [attr.aria-label]="i18n.t('progress.loading')">
        <df-brand-logo variant="loader" class="w-64 sm:w-80 md:w-96" />
        <div aria-hidden="true" class="relative h-1 w-24 overflow-hidden rounded-full bg-df-border">
          <div class="df-brand-loading absolute inset-y-0 left-0 w-1/3 rounded-full bg-df-accent"></div>
        </div>
      </div>
    </div>
  `
})
export class SplashScreenComponent {
  readonly i18n = inject(I18nService);
  /** When true, the splash screen initiates its fade-out sequence */
  public readonly isReady = input<boolean>(false);
}
