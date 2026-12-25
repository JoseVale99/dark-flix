/** Accept a video ID or a URL from an explicitly recognized YouTube host. */
export function youtubeTrailerId(value?: string | null): string | null {
  const raw = value?.trim() ?? '';
  const valid = (id: string | null) => id && /^[\w-]{11}$/.test(id) ? id : null;
  const direct = valid(raw);
  if (direct) return direct;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (url.hostname === 'youtu.be') return valid(url.pathname.split('/')[1] ?? '');
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname)) return null;
    if (url.pathname === '/watch') return valid(url.searchParams.get('v'));
    const [, route, id] = url.pathname.split('/');
    return ['embed', 'v', 'shorts'].includes(route) ? valid(id) : null;
  } catch { return null; }
}
