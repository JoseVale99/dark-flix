import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HeroBannerComponent } from './hero-banner';
import { ApiMedia } from '@models';

describe('HeroBannerComponent artwork', () => {
  const media = {
    _id: 10, title: 'Demo', slug: 'demo', type: 'movies',
    overview: 'Example', release_date: '2026-01-01',
    images: { backdrop: '/backdrops/demo.webp', poster: '/thumbs/demo.webp', logo: '' },
    gallery: '/demo-scene.jpg\n/another-scene.jpg',
  } as ApiMedia;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeroBannerComponent], providers: [provideRouter([])]
    }).compileComponents();
  });

  it('uses a single responsive 780/1280 hero from the gallery', () => {
    const fixture = TestBed.createComponent(HeroBannerComponent);
    fixture.componentRef.setInput('featuredPost', media);
    fixture.detectChanges();
    const images = fixture.nativeElement.querySelectorAll('img');
    expect(images.length).toBe(1);
    expect(images[0].getAttribute('srcset')).toContain('/w780/demo-scene.jpg 780w');
    expect(images[0].getAttribute('srcset')).toContain('/w1280/demo-scene.jpg 1280w');
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
  });

  it('falls back to the API backdrop if the gallery image fails', () => {
    const fixture = TestBed.createComponent(HeroBannerComponent);
    fixture.componentRef.setInput('featuredPost', media);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.onArtworkError(component.artwork()!.src);
    fixture.detectChanges();
    expect(component.artwork()?.src).toContain('/backdrops/demo.webp');
    expect(component.artwork()?.srcset).toBeNull();
    component.onArtworkError(component.artwork()!.src);
    expect(component.artwork()).toBeNull();
  });

  it('ignores malformed gallery paths and falls back without extra requests', () => {
    const fixture = TestBed.createComponent(HeroBannerComponent);
    fixture.componentRef.setInput('featuredPost', { ...media, gallery: 'https://invalid.test/image.jpg' });
    fixture.detectChanges();
    expect(fixture.componentInstance.artwork()?.src).toContain('/backdrops/demo.webp');
  });
  it('links to a trailer preview only for a valid trailer and does not mount a player', () => {
    const fixture = TestBed.createComponent(HeroBannerComponent);
    fixture.componentRef.setInput('featuredPost', { ...media, trailer: 'Demo1234567' });
    fixture.detectChanges();
    const link = fixture.nativeElement.querySelector('a[href*="preview=trailer"]');
    expect(link).toBeTruthy();
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
  });

  it('rotates deterministically, wraps and pauses on manual navigation', () => {
    const fixture = TestBed.createComponent(HeroBannerComponent);
    const second = {...media, _id: 11, title: 'Second', slug: 'second'};
    fixture.componentRef.setInput('featuredPosts', [media, second]);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component.activePost()?.title).toBe('Demo');
    component.move(1, true);
    fixture.detectChanges();
    expect(component.activePost()?.title).toBe('Second');
    expect(component.paused()).toBe(true);
    expect(fixture.nativeElement.querySelector('h1').textContent).toBe('Second');
    expect(fixture.nativeElement.querySelectorAll('img').length).toBe(1);
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
    component.move(1);
    expect(component.activePost()?.title).toBe('Demo');
    component.move(-1);
    expect(component.activePost()?.title).toBe('Second');
  });

});
