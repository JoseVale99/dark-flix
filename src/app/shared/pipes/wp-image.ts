import { Pipe, PipeTransform } from '@angular/core';
import { ApiMedia } from '@models';

@Pipe({
  name: 'wpImage',
  standalone: true
})
export class WpImagePipe implements PipeTransform {
  transform(post: ApiMedia | null | undefined, size: 'poster' | 'backdrop' | 'logo' = 'poster'): string {
    if (!post || !post.images) {
      return '';
    }

    const host = 'https://hackstore.mx/wp-content/uploads';
    
    // Devolver la imagen solicitada asumiendo fallback cruzado si algo falta
    switch(size) {
       case 'backdrop': return post.images.backdrop || post.images.poster ? host + (post.images.backdrop || post.images.poster) : '';
       case 'logo': return post.images.logo ? host + post.images.logo : '';
       case 'poster':
       default: 
           return post.images.poster || post.images.backdrop ? host + (post.images.poster || post.images.backdrop) : '';
    }
  }
}

/** Use the existing gallery metadata for landscape artwork, without extra API calls. */
export function responsiveArtwork(
  post: ApiMedia | null | undefined,
  failed: ReadonlySet<string>
): { src: string; srcset: string | null } | null {
  const path = post?.gallery?.split(/\r?\n/)
    .map(value => value.trim())
    .find(value => /^\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(value));
  const large = path ? 'https://image.tmdb.org/t/p/w1280' + path : '';
  if (large && !failed.has(large)) {
    return {
      src: large,
      srcset: 'https://image.tmdb.org/t/p/w780' + path + ' 780w, ' + large + ' 1280w',
    };
  }
  const fallback = new WpImagePipe().transform(post, 'backdrop');
  return fallback && !failed.has(fallback) ? { src: fallback, srcset: null } : null;
}
