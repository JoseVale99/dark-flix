import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

export type DfTheme = 'dark' | 'light';
const STORAGE_KEY = 'df.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly current = signal<DfTheme>('dark');
  readonly theme = this.current.asReadonly();

  constructor() {
    let initial: DfTheme = 'dark';
    try {
      if (this.document.defaultView?.localStorage.getItem(STORAGE_KEY) === 'light') initial = 'light';
    } catch {
      if (this.document.documentElement.dataset['theme'] === 'light') initial = 'light';
    }
    this.apply(initial);
  }

  toggle(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  setTheme(theme: DfTheme): void {
    this.apply(theme);
    try { this.document.defaultView?.localStorage.setItem(STORAGE_KEY, theme); } catch { /* storage unavailable */ }
  }

  private apply(theme: DfTheme): void {
    const color = theme === 'light' ? '#f5f2f3' : '#100f12';
    this.current.set(theme);
    const root = this.document.documentElement;
    root.dataset['theme'] = theme;
    root.style.colorScheme = theme;
    root.style.backgroundColor = color;
    this.document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }
}
