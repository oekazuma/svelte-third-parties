import { parseHttpsUrl } from '../https-url.js';

export const INSTAGRAM_ORIGIN = 'https://www.instagram.com';

/** The address to link to, and that of the embed, which only posts, reels and profiles have. */
export function getInstagramUrls(url: string, captioned: boolean): { page?: string; embed?: string } {
  const address = parseHttpsUrl(url.replace(/^http:/i, 'https:'));
  if (!address) return {};
  const { href: page, hostname, pathname } = address;
  if (!/(^|\.)(instagram\.com|instagr\.am)$/.test(hostname)) return { page };

  // Always `p`, also for reels, because Instagram answers with an empty page to `reels` and to the name of the account.
  // The codes behind `share` are other ones.
  const code = /^\/(?!share\/)(?:[\w.]+\/)?(?:p|reels?|tv)\/([\w-]+)(?:\/|$)/.exec(pathname)?.[1];
  if (code) return { page, embed: `${INSTAGRAM_ORIGIN}/p/${code}/embed/${captioned ? 'captioned/' : ''}` };
  const account = /^\/([\w.]+)\/?$/.exec(pathname)?.[1];
  return account ? { page, embed: `${INSTAGRAM_ORIGIN}/${account}/embed/` } : { page };
}
