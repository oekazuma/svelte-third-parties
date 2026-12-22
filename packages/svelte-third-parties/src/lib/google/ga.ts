import { getDataLayer, loadScript } from './load-script.js';

export interface GoogleAnalyticsProps {
  /** Your measurement ID. Usually starts with `G-`. */
  gaId: string;
  /** Name of the data layer. Defaults to `dataLayer`. */
  dataLayerName?: string;
  /** Enables the Google Analytics debug mode. */
  debugMode?: boolean;
  /** CSP nonce for the script element. */
  nonce?: string;
}

type Gtag = (...command: unknown[]) => void;

let gtag: Gtag | undefined;

function createGtag(dataLayerName: string): Gtag {
  return function (..._command) {
    // gtag.js only processes `arguments` objects and ignores plain arrays
    // oxlint-disable-next-line prefer-rest-params
    getDataLayer(dataLayerName).push(arguments);
  };
}

export function initGA({ gaId, dataLayerName = 'dataLayer', debugMode, nonce }: GoogleAnalyticsProps): void {
  const url = new URL('https://www.googletagmanager.com/gtag/js');
  url.searchParams.set('id', gaId);
  if (dataLayerName !== 'dataLayer') url.searchParams.set('l', dataLayerName);

  const send = createGtag(dataLayerName);
  // Third-party snippets, such as consent banners, expect the global that Google's own snippet defines.
  // It follows the data layer, but a function that another snippet defined stays.
  const globals = window as { gtag?: Gtag };
  if (!globals.gtag || globals.gtag === gtag) globals.gtag = send;
  gtag = send;

  loadScript(url, nonce, () => {
    send('js', new Date());
    if (debugMode) send('config', gaId, { debug_mode: true });
    else send('config', gaId);
  });
}

/** Sends a gtag.js command, for example `sendGAEvent('event', 'buttonClicked', { value: 'xyz' })`. */
export function sendGAEvent(...command: unknown[]): void {
  if (!gtag) {
    console.warn('svelte-third-parties: GA has not been initialized');
    return;
  }

  gtag(...command);
}
