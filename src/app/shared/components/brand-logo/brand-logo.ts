import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Shared vector logo. All motion is CSS-only and finishes after one entrance. */
@Component({
  selector: 'df-brand-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block shrink-0' },
  template: `
    <svg class="df-brand-logo block w-full h-auto overflow-visible" role="img" aria-label="DarkFlix"
         xmlns="http://www.w3.org/2000/svg" viewBox="0 0 244 56">
      <defs>
        <linearGradient [attr.id]="variant() + '-brand-gradient'" x2="1" y2="1">
          <stop stop-color="#ff6676" />
          <stop offset="1" stop-color="#d91f42" />
        </linearGradient>
      </defs>
      <g class="df-brand-mark">
        <path [attr.fill]="'url(#' + variant() + '-brand-gradient)'"
          d="M4 6h20c17 0 27 9 27 22S41 50 24 50H4V6Zm11 11v22h8c10 0 16-4 16-11s-6-11-16-11h-8Z"/>
        <path class="df-brand-play" fill="#ff6676" d="m24 21 10 7-10 7Z"/>
      </g>
      <text class="df-brand-wordmark fill-df-ink" x="62" y="39" font-family="system-ui,sans-serif"
        font-size="36" font-weight="750" letter-spacing="-1.6">Dark<tspan class="fill-df-accent-text">Flix</tspan></text>
    </svg>
  `
})
export class BrandLogoComponent {
  readonly variant = input.required<'navigation' | 'profiles' | 'loader'>();
}
