import { Component, ChangeDetectionStrategy, computed, inject, input, signal } from '@angular/core';
import { I18nService } from '@core/i18n/i18n.service';
import { PlaybackPositionService, PlaybackTarget, formatPlaybackTime, parsePlaybackTime } from '@services/playback-position';

@Component({
  selector: 'df-playback-bookmark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (target(); as item) {
      <details class="group rounded-xl border border-df-ink/10 bg-df-surface p-3 text-sm">
        <summary class="flex items-center justify-between gap-3 cursor-pointer font-semibold text-df-ink list-none">
          <span class="flex items-center gap-2">
            <svg aria-hidden="true" class="size-4 text-df-accent-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
            {{ i18n.t('details.playbackPosition') }}
          </span>
          <span class="text-df-muted tabular-nums">{{ saved() ? format(saved()!.seconds) : i18n.t('details.saveTime') }}</span>
        </summary>
        <p class="mt-3 text-xs leading-relaxed text-df-muted">{{ i18n.t('details.positionHint') }}</p>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <input #time type="text" inputmode="text" placeholder="00:00:00" autocomplete="off"
            [attr.aria-label]="i18n.t('details.playbackPosition')" [value]="saved() ? format(saved()!.seconds) : ''"
            class="min-w-0 w-28 rounded-lg border border-df-ink/15 bg-df-background px-3 py-2 text-df-ink"
            (input)="notice.set(null)" (keydown.enter)="save(time.value)" />
          <button type="button" (click)="save(time.value)" class="bg-df-accent hover:bg-df-accent-hover px-4 py-2 rounded-lg font-semibold text-white cursor-pointer">{{ i18n.t('details.saveTime') }}</button>
          @if (notice(); as message) { <span role="status" class="text-xs text-df-muted">{{ i18n.t(message) }}</span> }
        </div>
      </details>
    }
  `
})
export class PlaybackBookmarkComponent {
  readonly target = input<PlaybackTarget | null>(null);
  readonly i18n = inject(I18nService);
  private readonly positions = inject(PlaybackPositionService);
  readonly saved = computed(() => this.positions.get(this.target()));
  readonly notice = signal<'details.invalidTime' | 'details.timeSaved' | 'details.timeNotPersisted' | null>(null);
  readonly format = formatPlaybackTime;
  save(value: string): void {
    const item = this.target();
    const seconds = parsePlaybackTime(value);
    if (!item || seconds === null) { this.notice.set('details.invalidTime'); return; }
    this.notice.set(this.positions.save(item, seconds) ? 'details.timeSaved' : 'details.timeNotPersisted');
  }
}
