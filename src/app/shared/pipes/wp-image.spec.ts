import { WpImagePipe } from './wp-image';
import { ApiMedia } from '@models';

describe('WpImagePipe', () => {
  let pipe: WpImagePipe;

  beforeEach(() => {
    pipe = new WpImagePipe();
  });

  it('debe devolver vacío si el post es nulo', () => {
    expect(pipe.transform(null)).toBe('');
  });

  it('debe devolver url del poster con prefijo', () => {
    const mockPost = {
      images: {
        poster: '/thumbs/poster.webp',
        backdrop: '/backdrops/bg.webp'
      }
    } as ApiMedia;

    expect(pipe.transform(mockPost, 'poster')).toBe('https://hackstore.mx/wp-content/uploads/thumbs/poster.webp');
  });

  it('debe devolver url del backdrop nativo full', () => {
    const mockPost = {
      images: {
        poster: '/thumbs/poster.webp',
        backdrop: '/backdrops/bg.webp'
      }
    } as ApiMedia;

    expect(pipe.transform(mockPost, 'backdrop')).toBe('https://hackstore.mx/wp-content/uploads/backdrops/bg.webp');
  });
  it('no genera una petición al directorio de uploads si no hay imágenes', () => {
    const media = { images: { poster: '', backdrop: '', logo: '' } } as ApiMedia;
    expect(pipe.transform(media, 'poster')).toBe('');
    expect(pipe.transform(media, 'backdrop')).toBe('');
    expect(pipe.transform(media, 'logo')).toBe('');
  });
});
