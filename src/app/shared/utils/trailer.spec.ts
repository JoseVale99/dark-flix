import { youtubeTrailerId } from './trailer';

describe('youtubeTrailerId', () => {
  const id = 'Demo1234567';
  it('accepts IDs and known YouTube links without opening them', () => {
    expect(youtubeTrailerId(id)).toBe(id);
    expect(youtubeTrailerId(`https://www.youtube.com/watch?feature=share&v=${id}`)).toBe(id);
    expect(youtubeTrailerId(`https://youtu.be/${id}`)).toBe(id);
    expect(youtubeTrailerId(`https://www.youtube.com/embed/${id}`)).toBe(id);
  });
  it('rejects invalid hosts and IDs', () => {
    expect(youtubeTrailerId(`https://example.com/youtube.com/watch?v=${id}`)).toBeNull();
    expect(youtubeTrailerId('invalid')).toBeNull();
    expect(youtubeTrailerId('javascript:alert(1)')).toBeNull();
  });
});
