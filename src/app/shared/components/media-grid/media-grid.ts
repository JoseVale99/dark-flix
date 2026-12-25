import { Component, ChangeDetectionStrategy, inject, input, output } from '@angular/core';
import { I18nService } from '@core/i18n/i18n.service';
import { ApiMedia } from '@models';
import { MediaCardComponent } from '@shared/components/media-card/media-card';

@Component({
  selector: 'df-media-grid',
  template: `
    <div class="w-full">
      @if (title()) {
        <h2 class="text-2xl font-bold text-df-ink mb-6">{{ title() }}</h2>
      }
      
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-3 md:gap-4 motion-safe:animate-df-enter">
        @for (item of mediaItems(); track item._id) {
          <df-media-card [media]="item" (selected)="mediaSelected.emit($event)" />
        } @empty {
          <p class="text-df-muted col-span-full py-10 text-center">{{ i18n.t('grid.empty') }}</p>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MediaCardComponent]
})
export class MediaGridComponent {
  public readonly i18n = inject(I18nService);
  mediaItems = input.required<ApiMedia[]>();
  title = input<string>();
  mediaSelected = output<ApiMedia>();
}
