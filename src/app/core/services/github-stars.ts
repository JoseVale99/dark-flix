import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { timeout } from 'rxjs';

export const PROJECT_REPOSITORY = 'https://github.com/JoseVale99/dark-flix';
export const PROJECT_REPOSITORY_API = 'https://api.github.com/repos/JoseVale99/dark-flix';
const CACHE_KEY = 'df.github.stars';
const CACHE_TTL = 30 * 60 * 1000;

interface StarsCache {
  count: number;
  checkedAt: number;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/** Public repository metadata; no token, no blocking request and no polling. */
@Injectable({ providedIn: 'root' })
export class GithubStarsService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly count = signal<number | null>(null);
  private checkedAt = 0;
  private attempted = false;
  readonly stars = this.count.asReadonly();

  constructor() {
    try {
      const stored = this.document.defaultView?.localStorage.getItem(CACHE_KEY);
      if (!stored) return;
      const cached = JSON.parse(stored) as Partial<StarsCache>;
      if (isCount(cached.count) && typeof cached.checkedAt === 'number'
          && Number.isFinite(cached.checkedAt) && cached.checkedAt <= Date.now()) {
        this.count.set(cached.count);
        this.checkedAt = cached.checkedAt;
      }
    } catch { /* Storage can be unavailable; the repository link still works. */ }
  }

  refresh(): void {
    if (this.attempted || !this.document.defaultView) return;
    if (this.count() !== null && Date.now() - this.checkedAt < CACHE_TTL) return;
    this.attempted = true;
    this.http.get<{ stargazers_count?: unknown }>(PROJECT_REPOSITORY_API)
      .pipe(timeout(5000))
      .subscribe({
        next: response => {
          if (!isCount(response?.stargazers_count)) return;
          this.count.set(response.stargazers_count);
          this.checkedAt = Date.now();
          try {
            this.document.defaultView?.localStorage.setItem(CACHE_KEY, JSON.stringify({
              count: response.stargazers_count, checkedAt: this.checkedAt
            }));
          } catch { /* A live count remains available even without local storage. */ }
        },
        error: () => { /* Retain the last verified count, or display the link without a number. */ }
      });
  }
}
