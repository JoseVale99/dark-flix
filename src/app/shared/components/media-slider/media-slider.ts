import { Component, ChangeDetectionStrategy, inject, input, output, ViewChild, ElementRef, signal, AfterViewInit, OnDestroy, afterRenderEffect } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@core/i18n/i18n.service';
import { ApiMedia } from '@models';
import { MediaCardComponent } from '@shared/components/media-card/media-card';
import { SkeletonCardComponent } from '@shared/components/skeleton-card/skeleton-card';

@Component({
  selector: 'df-media-slider',
  template: `
    <div class="w-full relative group" (mouseenter)="checkScroll()">
      <div class="flex items-center justify-between gap-3 px-(--df-gutter) mb-1">
        <h2 class="min-w-0 text-xl md:text-2xl font-bold tracking-tight text-df-ink">{{ title() }}</h2>
        @if (catalogLink(); as link) {
          <a [routerLink]="link" class="shrink-0 inline-flex items-center gap-1.5 rounded-md px-2 py-2 text-xs sm:text-sm font-semibold text-df-muted hover:text-df-ink focus-visible:outline-2 focus-visible:outline-df-accent transition-colors">
            {{ i18n.t('slider.exploreAll') }}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="size-4 text-df-accent-text" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
          </a>
        }
      </div>

      <!-- Zona del Carrusel con padding Vertical para que el scale-110 de las tarjetas no se recite -->
      <div class="relative w-full">
        <!-- Botón Anterior (Estilo Circular Seguro para Hover) -->
        <button
          type="button" [attr.aria-label]="i18n.t('slider.previous')" (click)="scrollLeft()"
          [class.hidden]="!canScrollLeft()"
          [class.md:flex]="canScrollLeft()"
          class="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 h-10 w-10 md:h-12 md:w-12 bg-df-surface/90 hover:bg-df-overlay border border-gray-500/40 rounded-full items-center justify-center z-70 text-df-ink opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-300 hover:scale-110 cursor-pointer shadow-lg backdrop-blur-sm hidden pointer-events-none md:pointer-events-auto">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-5 h-5 md:w-6 md:h-6"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
        </button>

        <!-- Botón Siguiente (Estilo Circular Seguro para Hover) -->
        <button
          type="button" [attr.aria-label]="i18n.t('slider.next')" (click)="scrollRight()"
          [class.hidden]="!canScrollRight()"
          [class.md:flex]="canScrollRight()"
          class="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 h-10 w-10 md:h-12 md:w-12 bg-df-surface/90 hover:bg-df-overlay border border-gray-500/40 rounded-full items-center justify-center z-70 text-df-ink opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-300 hover:scale-110 cursor-pointer shadow-lg backdrop-blur-sm hidden pointer-events-none md:pointer-events-auto">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-5 h-5 md:w-6 md:h-6"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
        </button>

        <!-- Contenedor con scroll padding ancho -->
        <div
          #sliderRef
          (scroll)="checkScroll()"
          class="flex gap-3 md:gap-4 overflow-x-auto overflow-y-visible snap-x snap-proximity px-(--df-gutter) py-3 md:py-4 motion-safe:scroll-smooth hide-scrollbar scroll-px-(--df-gutter)"
>

          @if (loading()) {
              <!-- Skeletons placeholders -->
              @for (item of [1,2,3,4,5,6,7,8]; track item) {
                  <div class="snap-start shrink-0 w-36 sm:w-40 lg:w-44 xl:w-48">
                      <df-skeleton-card />
                  </div>
              }
          } @else {
              @for (media of mediaItems(); track media._id) {
                  <div class="snap-start shrink-0 w-36 sm:w-40 lg:w-44 xl:w-48 relative z-0 hover:z-50">
                      <df-media-card [media]="media" (selected)="mediaSelected.emit($event)" />
                  </div>
              } @empty {
                  <p class="text-df-subtle">{{ i18n.t('slider.empty') }}</p>
              }
          }
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MediaCardComponent, SkeletonCardComponent]
})
export class MediaSliderComponent implements AfterViewInit, OnDestroy {
  public readonly i18n = inject(I18nService);
  title = input.required<string>();
  mediaItems = input.required<ApiMedia[]>();
  loading = input<boolean>(false);
  catalogLink = input<string>();

  mediaSelected = output<ApiMedia>();

  @ViewChild('sliderRef') sliderRef!: ElementRef<HTMLDivElement>;

  canScrollLeft = signal(false);
  canScrollRight = signal(false);
  private observer: ResizeObserver | null = null;

  constructor() {
    afterRenderEffect({ read: () => {
      this.mediaItems();
      this.loading();
      this.checkScroll();
    } });
  }

  ngAfterViewInit() {
    this.checkScroll();

    if (typeof ResizeObserver !== 'undefined' && this.sliderRef) {
      this.observer = new ResizeObserver(() => this.checkScroll());
      this.observer.observe(this.sliderRef.nativeElement);
    }
  }

  ngOnDestroy() {
    this.observer?.disconnect();
  }

  checkScroll() {
    if (!this.sliderRef) return;
    const el = this.sliderRef.nativeElement;

    // Actualizar márgenes de scrolleo con tolerancia de 2px
    this.canScrollLeft.set(el.scrollLeft > 2);
    this.canScrollRight.set(Math.ceil(el.scrollLeft + el.clientWidth) < el.scrollWidth - 2);
  }

  scrollLeft() {
    if (this.sliderRef) {
      const el = this.sliderRef.nativeElement;
      const scrollAmount = el.clientWidth * 0.75;
      el.scrollBy({ left: -scrollAmount, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }

  scrollRight() {
    if (this.sliderRef) {
      const el = this.sliderRef.nativeElement;
      const scrollAmount = el.clientWidth * 0.75;
      el.scrollBy({ left: scrollAmount, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }
}
