import { loadScript, type LoadTrigger } from '../load-script.js';

export interface MatomoProps {
  /** URL of your Matomo, such as `https://matomo.example.com` or `https://example.matomo.cloud`. */
  url: string;
  /** ID of your site in Matomo. */
  siteId: string | number;
  /** File of the script below `url`. Defaults to `matomo.js`. */
  jsTrackerFile?: string;
  /** File below `url` that takes the reports. Defaults to `matomo.php`. */
  phpTrackerFile?: string;
  /** Counts without cookies. */
  disableCookies?: boolean;
  /** Measures the time on a page more exactly, with one more request when the visitor leaves it. */
  enableHeartBeatTimer?: boolean;
  /** Seconds without another request after which this one is sent. Defaults to 15. */
  heartBeatTimerInterval?: number;
  /** Runs before the first page view, for example to call `push(['requireConsent'])`. */
  onInitialization?: () => void;
  /** With `false` the first page is not counted by itself. */
  auto?: boolean;
  /** Delays the script. The calls until then wait. By default it loads during hydration. */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

export interface MatomoEvent {
  category: string;
  action: string;
  name?: string;
  value?: number;
}

interface MatomoTagManagerBaseProps {
  /** Delays the container. The entries until then are queued. By default it loads during hydration. */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

export type MatomoTagManagerProps = MatomoTagManagerBaseProps &
  (
    | {
        /** URL of your Matomo. */
        url: string;
        /** ID of the container, such as `aBcDeF12`. */
        containerId: string;
        containerUrl?: undefined;
      }
    | {
        /** URL of the container, for example in Matomo Cloud or for another environment than the live one. */
        containerUrl: string;
        url?: undefined;
        containerId?: undefined;
      }
  );

/** Matomo replaces `_paq` with an object that only has `push`. */
const getWindow = () => globalThis as { _paq?: unknown[]; _mtm?: unknown[] };

const getBase = (url: string) => new URL(`${url.replace(/\/+$/, '')}/`, document.baseURI);

let previous: string | undefined;

function getQueue(): unknown[] | undefined {
  if (typeof window === 'undefined') return;
  const queue = getWindow()._paq;
  // Nothing is kept for later, because the component can wait for a consent
  if (!queue) console.warn('svelte-third-parties: Matomo has not been initialized');
  return queue;
}

/**
 * Passes a command to Matomo, such as `['setUserId', '42']`. Matomo throws for one that it does not know. Before the
 * script such a command stops the tracking.
 */
export function push(command: unknown[]): void {
  getQueue()?.push(command);
}

/** Sends an event. */
export function sendEvent({ category, action, name, value }: MatomoEvent): void {
  push(['trackEvent', category, action, name, value]);
}

function countPage(href: string, documentTitle: string) {
  const title = ['setDocumentTitle', documentTitle];
  // Matomo would report the page from which the visitor has come to the site
  if (previous) push(['setReferrerUrl', previous]);
  previous = new URL(href, location.href).href;
  push(['setCustomUrl', previous]);
  push(title);
  push(['trackPageView']);
  return title;
}

/** Counts a page view, by default of the current page. */
export function trackPageView({ href, documentTitle }: { href?: string; documentTitle?: string } = {}): void {
  if (getQueue()) countPage(href ?? location.href, documentTitle ?? document.title);
}

export function initMatomo({
  url,
  siteId,
  jsTrackerFile = 'matomo.js',
  phpTrackerFile = 'matomo.php',
  disableCookies,
  enableHeartBeatTimer,
  heartBeatTimerInterval = 15,
  onInitialization,
  auto = true,
  trigger,
  nonce
}: MatomoProps): (() => void) | undefined {
  const base = getBase(url);
  return loadScript(new URL(jsTrackerFile, base), { nonce, trigger }, () => {
    getWindow()._paq ??= [];
    push(['setTrackerUrl', new URL(phpTrackerFile, base).href]);
    push(['setSiteId', siteId]);
    push(['enableLinkTracking']);
    if (disableCookies) push(['disableCookies']);
    if (enableHeartBeatTimer) push(['enableHeartBeatTimer', heartBeatTimerInterval]);
    onInitialization?.();
    if (!auto) return;
    const title = countPage(location.href, document.title);
    // Without server-side rendering the page gets its title only after this
    queueMicrotask(() => (title[1] = document.title));
  });
}

/** Passes an entry to the Tag Manager. Entries from before the container are queued. */
export function pushTagManager(entry: Record<string, unknown>): void {
  if (typeof window !== 'undefined') (getWindow()._mtm ??= []).push(entry);
}

export function initTagManager({
  url = '',
  containerId,
  containerUrl,
  trigger,
  nonce
}: MatomoTagManagerProps): (() => void) | undefined {
  const container = containerUrl
    ? new URL(containerUrl, document.baseURI)
    : new URL(`js/container_${containerId}.js`, getBase(url));
  return loadScript(container, { nonce, trigger }, () =>
    pushTagManager({ 'mtm.startTime': Date.now(), event: 'mtm.Start' })
  );
}
