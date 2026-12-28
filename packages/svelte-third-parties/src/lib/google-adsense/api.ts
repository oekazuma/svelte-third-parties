import { requestSingle } from '../load-script.js';

/** `window.adsbygoogle` once the script has run. Before that it can be an array. */
export interface AdsenseApi {
  loaded: boolean;
  /** Takes the first `ins.adsbygoogle` that has no ad yet, and throws when it cannot fill it. */
  push(command: object): void;
}

const scope = globalThis as unknown as { adsbygoogle?: AdsenseApi };

/** Uses the script that the page has, also when its URL names no client, or another one. */
export async function loadAdsense(client: string, nonce?: string): Promise<AdsenseApi> {
  const url = new URL('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
  url.searchParams.set('client', client);
  const attributes = { nonce, crossorigin: 'anonymous' };
  await requestSingle('script[src*="/pagead/js/adsbygoogle.js"]', () => !!scope.adsbygoogle?.loaded, url, attributes);
  return scope.adsbygoogle!;
}
