import type { LoadTrigger } from '../load-script.js';
import { createTracker } from '../tracker.js';

/** The [options of the script](https://usefathom.com/docs/script/script-advanced). Read once, when it loads. */
export interface FathomOptions {
  /** URL of the script. Defaults to `https://cdn.usefathom.com/script.js`. */
  url?: string;
  /** With `false` the first page is not counted by itself. */
  auto?: boolean;
  /** Sends nothing when the browser asks not to be tracked. */
  honorDNT?: boolean;
  /** With `false` Fathom reports the address of the page, not that of its `<link rel="canonical">`. */
  canonical?: boolean;
  /** Hostnames to track. Fathom recommends the settings of your site for this. */
  includedDomains?: string[];
  /** Hostnames not to track. */
  excludedDomains?: string[];
  /**
   * Counts client-side navigations. In SvelteKit call `trackPageview()` in `afterNavigate` instead, because Fathom
   * counts before the page has its new canonical address.
   */
  spa?: 'auto' | 'history' | 'hash';
}

export interface FathomProps extends FathomOptions {
  /** ID of your site in Fathom. */
  siteId: string;
  /** Delays the script. The calls until then wait. By default it loads during hydration. */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

interface Fathom {
  /** Counts a page view, by default of the current page. */
  trackPageview: (options?: { url?: string; referrer?: string }) => void;
  /** Sends an event. `_value` is an amount in cents. */
  trackEvent: (eventName: string, options?: { _value?: number; _site_id?: string }) => void;
  /** @deprecated Fathom has replaced goals with `trackEvent`. */
  trackGoal: (code: string, cents: number) => void;
  /** Sends everything from now on to another site. */
  setSite: (id: string) => void;
  /** Stops the tracking in this browser. Fathom confirms it with an `alert`. */
  blockTrackingForMe: () => void;
  /** Turns the tracking in this browser on again. Fathom confirms it with an `alert`. */
  enableTrackingForMe: () => void;
}

const getFathom = () => (globalThis as { fathom?: Record<keyof Fathom, (...args: unknown[]) => void> }).fathom;

const tracker = createTracker('Fathom', () => Boolean(getFathom()));

const SELECTOR = 'script[data-site][src$="/script.js"]';

let pending = 0;

export function initFathom({
  siteId,
  url = 'https://cdn.usefathom.com/script.js',
  auto = true,
  honorDNT,
  canonical,
  includedDomains,
  excludedDomains,
  spa,
  trigger,
  nonce
}: FathomProps): () => void {
  tracker.announce();

  const attributes = {
    nonce,
    'data-site': siteId,
    'data-auto': auto ? undefined : false,
    'data-honor-dnt': honorDNT,
    'data-canonical': canonical,
    'data-included-domains': includedDomains,
    'data-excluded-domains': excludedDomains,
    'data-spa': spa
  };
  return tracker.load(SELECTOR, new URL(url, document.baseURI), attributes, trigger);
}

/** Loads Fathom. The component `FathomAnalytics` does the same. */
export function load(siteId: string, options?: FathomOptions): void {
  if (typeof window !== 'undefined') initFathom({ ...options, siteId });
}

const call =
  (method: keyof Fathom) =>
  async (...args: unknown[]) => {
    if (!getFathom()) await tracker.settled();
    getFathom()?.[method](...args);
  };

export const trackPageview: Fathom['trackPageview'] = async (options) => {
  if (!options && !getFathom()) {
    const latest = ++pending;
    await tracker.settled();
    // Fathom takes the address from the page, so all calls that have waited mean the page of now. It counts that one
    // by itself, unless its script says otherwise. This can be a script of the page, with other settings.
    if (latest !== pending || !getFathom()) return;
    if (document.querySelector<HTMLScriptElement>(SELECTOR)?.dataset.auto !== 'false') return;
  }
  call('trackPageview')(options);
};
export const trackEvent: Fathom['trackEvent'] = call('trackEvent');
export const trackGoal: Fathom['trackGoal'] = call('trackGoal');
export const setSite: Fathom['setSite'] = call('setSite');
export const blockTrackingForMe: Fathom['blockTrackingForMe'] = call('blockTrackingForMe');
export const enableTrackingForMe: Fathom['enableTrackingForMe'] = call('enableTrackingForMe');

/** Whether the tracking is on in this browser. */
export function isTrackingEnabled(): boolean {
  // Node has a `localStorage` too, and warns when it is read
  if (typeof window === 'undefined') return true;
  try {
    return !localStorage.getItem('blockFathomTracking');
  } catch {
    // In a browser that allows the page no storage
    return true;
  }
}
