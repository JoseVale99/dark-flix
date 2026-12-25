import { ChangeDetectionStrategy, Component, signal, PLATFORM_ID, inject, computed } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { I18nService } from '@core/i18n/i18n.service';

@Component({
  selector: 'df-pwa-install-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <div [class.bottom-6]="isProfilesPage()"
           [class.bottom-20]="!isProfilesPage()"
           class="fixed left-1/2 -translate-x-1/2 z-250 w-[calc(100%-2rem)] max-w-md
                  bg-df-surface/95 backdrop-blur-xl border border-df-ink/10 rounded-2xl shadow-2xl
                  flex items-center gap-4 px-5 py-4 animate-fade-in">

        <!-- Logo / Ícono -->
        <div class="shrink-0 w-12 h-12 bg-df-accent rounded-xl flex items-center justify-center shadow-lg">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7 text-df-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        </div>

        <!-- Texto -->
        <div class="flex-1 min-w-0">
          <p class="text-df-ink font-bold text-sm leading-tight">{{ i18n.t('pwa.title') }}</p>
          <p class="text-df-subtle text-xs mt-0.5 leading-tight">{{ i18n.t('pwa.subtitle') }}</p>
        </div>

        <!-- Botones -->
        <div class="flex flex-col gap-1.5 shrink-0">
          <button (click)="install()"
                  class="bg-df-accent hover:bg-df-accent-dark text-white text-xs font-bold px-4 py-2 rounded-lg transition-all cursor-pointer shadow">
            {{ i18n.t('pwa.install') }}
          </button>
          <button (click)="dismiss()"
                  class="text-df-subtle hover:text-df-ink text-xs text-center transition-colors cursor-pointer">
            {{ i18n.t('pwa.later') }}
          </button>
        </div>
      </div>
    }
  `
})
export class PwaInstallBannerComponent {
  public readonly i18n = inject(I18nService);
  private platformId = inject(PLATFORM_ID);
  private router     = inject(Router);
  visible = signal(false);

  // Detectar si estamos en perfiles para ajustar posición
  isProfilesPage = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      map(() => this.router.url.includes('/profiles'))
    ),
    { initialValue: typeof window !== 'undefined' && window.location.pathname.includes('profiles') }
  );

  // El navegador dispara este evento cuando la PWA es instalable
  private deferredPrompt: any = null;

  constructor() {
    if (!isPlatformBrowser(this.platformId)) return;

    // Prevenimos el mini-infobar del browser y guardamos el evento para lanzarlo nosotros
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e;
      // Mostrar el banner tras 4 segundos para no interrumpir la primera carga
      setTimeout(() => this.visible.set(true), 4000);
    });

    // Si el usuario ya instaló la app, ocultamos el banner
    window.addEventListener('appinstalled', () => {
      this.visible.set(false);
      this.deferredPrompt = null;
    });
  }

  install(): void {
    if (!this.deferredPrompt) return;
    this.deferredPrompt.prompt();
    this.deferredPrompt.userChoice.then(() => {
      this.deferredPrompt = null;
      this.visible.set(false);
    });
  }

  dismiss(): void {
    this.visible.set(false);
    this.deferredPrompt = null;
  }
}
