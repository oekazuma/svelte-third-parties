import { loadScript, type LoadTrigger } from '../load-script.js';

const methods = [
  'page',
  'track',
  'identify',
  'instances',
  'debug',
  'on',
  'off',
  'once',
  'ready',
  'alias',
  'group',
  'enableCookie',
  'disableCookie',
  'holdConsent',
  'revokeConsent',
  'grantConsent'
] as const;

type TtqMethod = (typeof methods)[number];
export type Ttq = Record<TtqMethod, (...args: unknown[]) => void>;

/** The parts of the global that `events.js` reads for each pixel. */
interface TtqRegistry {
  _i?: Record<string, unknown[] & { _u?: string }>;
  _t?: Record<string, number>;
  _o?: Record<string, object>;
}

export interface TikTokPixelProps {
  /** Your pixel ID. */
  pixelId: string;
  /**
   * URL of `events.js`, if the base code of your pixel has another one.
   * Defaults to `https://analytics.tiktok.com/i18n/pixel/events.js`.
   */
  scriptUrl?: string;
  /**
   * Consent to assume until `updateTikTokConsent` is called. With `denied` the events wait.
   * Applies to every pixel on the page.
   */
  defaultConsent?: 'granted' | 'denied';
  /** Runs before the page view is sent, for example to call `ttq.identify({ email })`. */
  onBeforeStart?: (ttq: Ttq) => void;
  /** Delays the script. The events until then are queued. By default it loads during hydration. */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

let choice: 'granted' | 'denied' | undefined;

function getTtq(): Ttq & TtqRegistry {
  const globals = window as { ttq?: Ttq & TtqRegistry; TiktokAnalyticsObject?: string };
  // `events.js` replaces the methods, so they must not be defined again for the next pixel.
  if (globals.ttq) return globals.ttq;

  const setAndDefer = (target: unknown[], method: string) =>
    Object.assign(target, { [method]: (...args: unknown[]) => void target.push([method, ...args]) });
  const deferAll = (target: unknown[]) => {
    for (const method of methods) setAndDefer(target, method);
    return target;
  };

  const ttq = deferAll([]) as unknown as Ttq & TtqRegistry;
  Object.assign(ttq, { methods, setAndDefer, instance: (id: string) => deferAll(ttq._i?.[id] ?? []) });

  globals.TiktokAnalyticsObject = 'ttq';
  return (globals.ttq = ttq);
}

const sendChoice = (state: 'granted' | 'denied') =>
  state === 'granted' ? getTtq().grantConsent() : getTtq().revokeConsent();

export function initTikTokPixel({
  pixelId,
  scriptUrl = 'https://analytics.tiktok.com/i18n/pixel/events.js',
  defaultConsent,
  onBeforeStart,
  trigger,
  nonce
}: TikTokPixelProps): (() => void) | undefined {
  const url = new URL(scriptUrl, document.baseURI);
  const baseUrl = url.href;
  url.searchParams.set('sdkid', pixelId);
  url.searchParams.set('lib', 'ttq');

  return loadScript(url, { nonce, trigger }, () => {
    const ttq = getTtq();
    if (choice) sendChoice(choice);
    // Not `revokeConsent`, which drops the events instead of keeping them until the visitor agrees.
    else if (defaultConsent === 'denied') ttq.holdConsent();
    onBeforeStart?.(ttq);

    (ttq._i ??= {})[pixelId] = Object.assign([], { _u: baseUrl });
    (ttq._t ??= {})[pixelId] = Date.now();
    (ttq._o ??= {})[pixelId] = {};
    ttq.page();
  });
}

/** Calls a method of `ttq`, for example `sendTikTokEvent('track', 'Purchase', { value: 10, currency: 'USD' })`. */
export function sendTikTokEvent(method: TtqMethod, ...args: unknown[]): void {
  if (!('ttq' in globalThis)) {
    console.warn('svelte-third-parties: TikTok Pixel has not been initialized');
    return;
  }

  getTtq()[method](...args);
}

/** Tells the TikTok Pixel what the visitor chose. A component that is rendered later applies the choice too. */
export function updateTikTokConsent(state: 'granted' | 'denied'): void {
  choice = state;
  if ('ttq' in globalThis) sendChoice(state);
}
