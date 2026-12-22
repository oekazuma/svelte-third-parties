import { loadScript, type LoadTrigger } from '../load-script.js';

export type Fbq = (...command: unknown[]) => void;

interface FbqStub extends Fbq {
  /** Set by `fbevents.js` when it takes over. */
  callMethod?: Fbq;
  queue: unknown[][];
}

export interface MetaPixelProps {
  /** Your pixel ID, also called dataset ID. */
  pixelId: string;
  /**
   * Customer data for [advanced matching](https://developers.facebook.com/docs/meta-pixel/advanced/advanced-matching),
   * such as `{ em: email }`. Read once, when the component is first rendered.
   */
  userData?: Record<string, string>;
  /**
   * Consent to assume until `updateMetaConsent` is called. With `denied` the events wait.
   * Applies to every pixel on the page.
   */
  defaultConsent?: 'granted' | 'denied';
  /** Runs before the `init` command, for example to call `fbq('dataProcessingOptions', ['LDU'], 0, 0)`. */
  onBeforeStart?: (fbq: Fbq) => void;
  /**
   * Delays the script. The events until then are queued. By default it loads during hydration.
   * All pixels share the script, so the first trigger that fires starts them all.
   */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

const pixels = new Set<string>();
let choice: 'granted' | 'denied' | undefined;

function getFbq(): Fbq {
  const globals = window as { fbq?: Fbq; _fbq?: Fbq };
  if (globals.fbq) return globals.fbq;

  const fbq = ((...command) => {
    if (fbq.callMethod) fbq.callMethod(...command);
    // `fbevents.js` stops reading the queue at a `revoke`, so a `grant` further back would never be found.
    else if (command[0] === 'consent') fbq.queue = [command, ...fbq.queue.filter(([name]) => name !== 'consent')];
    else fbq.queue.push(command);
  }) as FbqStub;
  Object.assign(fbq, { push: fbq, loaded: true, version: '2.0', queue: [] });

  globals._fbq ??= fbq;
  return (globals.fbq = fbq);
}

const sendConsent = (state: 'granted' | 'denied') => getFbq()('consent', state === 'granted' ? 'grant' : 'revoke');

export function initMetaPixel({
  pixelId,
  userData,
  defaultConsent,
  onBeforeStart,
  trigger,
  nonce
}: MetaPixelProps): (() => void) | undefined {
  // All pixels share one script, so `loadScript` cannot tell which of them have started.
  if (!pixels.has(pixelId)) {
    const fbq = getFbq();
    if (choice) sendConsent(choice);
    else if (defaultConsent === 'denied') sendConsent('denied');
    onBeforeStart?.(fbq);

    if (userData) fbq('init', pixelId, userData);
    else fbq('init', pixelId);
    fbq('track', 'PageView');
    pixels.add(pixelId);
  }

  return loadScript(new URL('https://connect.facebook.net/en_US/fbevents.js'), { nonce, trigger });
}

/** Calls `fbq()`, for example `sendMetaEvent('track', 'Purchase', { value: 10, currency: 'USD' })`. */
export function sendMetaEvent(...command: unknown[]): void {
  if (!('fbq' in globalThis)) {
    console.warn('svelte-third-parties: Meta Pixel has not been initialized');
    return;
  }

  getFbq()(...command);
}

/** Tells the Meta Pixel what the visitor chose. A component that is rendered later applies the choice too. */
export function updateMetaConsent(state: 'granted' | 'denied'): void {
  choice = state;
  if ('fbq' in globalThis) sendConsent(state);
}
