/** Stable avatar IDs preserve existing profiles and saved playback data. */
export const PROFILE_ICON_KEYS = [
  'cinema', 'user', 'crown', 'star', 'gamepad', 'ghost', 'planet', 'lightning', 'fire', 'robot', 'heart', 'skull', 'panda', 'cat', 'owl', 'ninja'
] as const;
export type ProfileIconKey = typeof PROFILE_ICON_KEYS[number];

/** Only allow local, known artwork paths; old or invalid values use the classic portrait. */
export function profileAvatarUrl(key: string): string {
  const avatar = PROFILE_ICON_KEYS.includes(key as ProfileIconKey) ? key : 'user';
  return `/images/avatars/${avatar}.svg`;
}
