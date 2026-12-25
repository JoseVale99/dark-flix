import { PROFILE_ICON_KEYS, profileAvatarUrl } from './profile-icons';

describe('Profile avatars', () => {
  it('preserves old IDs and offers 16 unique local stickers', () => {
    expect(PROFILE_ICON_KEYS).toHaveLength(16);
    expect(new Set(PROFILE_ICON_KEYS).size).toBe(16);
    expect(PROFILE_ICON_KEYS).toContain('cinema');
    expect(profileAvatarUrl('user')).toBe('/images/avatars/user.svg');
    expect(profileAvatarUrl('astronaut')).toBe('/images/avatars/user.svg');
    expect(profileAvatarUrl('../secret')).toBe('/images/avatars/user.svg');
  });
});
