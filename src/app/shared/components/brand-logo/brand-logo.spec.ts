import { TestBed } from '@angular/core/testing';
import { BrandLogoComponent } from './brand-logo';

describe('BrandLogoComponent', () => {
  it('renders a self-contained accessible SVG with a scoped gradient', () => {
    const fixture = TestBed.createComponent(BrandLogoComponent);
    fixture.componentRef.setInput('variant', 'navigation');
    fixture.detectChanges();
    const logo = fixture.nativeElement.querySelector('svg');
    expect(logo.getAttribute('aria-label')).toBe('DarkFlix');
    expect(logo.querySelector('linearGradient').id).toBe('navigation-brand-gradient');
    expect(logo.querySelector('.df-brand-mark')).not.toBeNull();
    expect(logo.querySelector('.df-brand-play')).not.toBeNull();
    expect(logo.querySelector('image')).toBeNull();
  });
});
