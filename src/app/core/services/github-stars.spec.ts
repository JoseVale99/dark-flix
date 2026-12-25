import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GithubStarsService, PROJECT_REPOSITORY_API } from './github-stars';

describe('GithubStarsService', () => {
  const key = 'df.github.stars';

  beforeEach(() => {
    localStorage.removeItem(key);
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
  });
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.removeItem(key);
  });

  it('loads the public count once, including zero, without a token', () => {
    const service = TestBed.inject(GithubStarsService);
    service.refresh();
    service.refresh();
    const request = TestBed.inject(HttpTestingController).expectOne(PROJECT_REPOSITORY_API);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({stargazers_count: 0});
    expect(service.stars()).toBe(0);
    expect(JSON.parse(localStorage.getItem(key)!).count).toBe(0);
  });

  it('uses a fresh cached count without making a request', () => {
    localStorage.setItem(key, JSON.stringify({count: 12, checkedAt: Date.now()}));
    const service = TestBed.inject(GithubStarsService);
    service.refresh();
    expect(service.stars()).toBe(12);
    TestBed.inject(HttpTestingController).expectNone(PROJECT_REPOSITORY_API);
  });

  it('keeps a verified stale count if GitHub cannot respond', () => {
    localStorage.setItem(key, JSON.stringify({count: 7, checkedAt: Date.now() - 3600000}));
    const service = TestBed.inject(GithubStarsService);
    service.refresh();
    TestBed.inject(HttpTestingController).expectOne(PROJECT_REPOSITORY_API).flush({}, {status: 403, statusText: 'Rate limit'});
    expect(service.stars()).toBe(7);
  });

  it('does not invent a count from an invalid response', () => {
    const service = TestBed.inject(GithubStarsService);
    service.refresh();
    TestBed.inject(HttpTestingController).expectOne(PROJECT_REPOSITORY_API).flush({stargazers_count: -1});
    expect(service.stars()).toBeNull();
  });
});
