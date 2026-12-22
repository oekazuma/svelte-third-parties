export const PLAYER_ORIGIN = 'https://player.vimeo.com';

/** The URLs of the player and of the page on vimeo.com. An unlisted video needs its hash, `h` in `params`, in both. */
export function getVimeoUrls(videoid: string | number, params?: string): { player: string; page: string } {
  const id = encodeURIComponent(videoid);
  const query = new URLSearchParams(params);
  if (!query.has('dnt')) query.set('dnt', '1');
  const hash = query.get('h');

  return {
    player: `${PLAYER_ORIGIN}/video/${id}?${query}`,
    page: `https://vimeo.com/${id}${hash ? `/${encodeURIComponent(hash)}` : ''}`
  };
}
