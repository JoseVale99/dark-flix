import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.removeItem('df.theme');
    TestBed.configureTestingModule({});
  });
  afterEach(() => {
    localStorage.removeItem('df.theme');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('style');
  });

  it('starts dark and persists a toggle on the document', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.theme()).toBe('dark');
    service.toggle();
    expect(service.theme()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(localStorage.getItem('df.theme')).toBe('light');
    service.toggle();
    expect(service.theme()).toBe('dark');
  });

  it('restores the stored light preference', () => {
    localStorage.setItem('df.theme', 'light');
    expect(TestBed.inject(ThemeService).theme()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
  });
});
