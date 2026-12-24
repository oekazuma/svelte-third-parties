import { requestSingle } from '../load-script.js';

interface Twttr {
  ready(callback: () => void): void;
  /** Exists as soon as the script has run. The snippet of X creates only `ready`. */
  widgets?: Widgets;
}

export interface Widgets {
  /** Adds the post to the end of the element. Resolves with nothing when there is no such post. */
  createTweet(id: string, element: HTMLElement, options: object): Promise<HTMLElement | undefined>;
}

const scope = globalThis as unknown as { twttr?: Twttr };

export async function loadWidgets(nonce?: string): Promise<Widgets> {
  const url = new URL('https://platform.twitter.com/widgets.js');
  await requestSingle('script[src*="platform.twitter.com/widgets.js"]', () => !!scope.twttr?.widgets, url, { nonce });
  return new Promise((resolve) => scope.twttr!.ready(() => resolve(scope.twttr!.widgets!)));
}
