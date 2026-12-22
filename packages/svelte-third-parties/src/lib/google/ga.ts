import { startDataLayer, type DefaultConsent } from './consent.js';
import { createGtag, type Gtag } from './data-layer.js';
import { loadScript, type LoadTrigger } from '../load-script.js';

export interface GoogleAnalyticsProps {
  /** Your measurement ID. Usually starts with `G-`. */
  gaId: string;
  /** URL of `gtag.js`, such as the path of a Google tag gateway. Defaults to `https://www.googletagmanager.com/gtag/js`. */
  gaScriptUrl?: string;
  /** Name of the data layer. Defaults to `dataLayer`. */
  dataLayerName?: string;
  /** Enables the Google Analytics debug mode. */
  debugMode?: boolean;
  /**
   * [Fields](https://developers.google.com/analytics/devguides/collection/ga4/reference/config) of the `config`
   * command, such as `send_page_view` or `user_id`. Read once, when the script loads.
   */
  config?: Record<string, unknown>;
  /** Consent to assume until `updateConsent` is called. Pass an array to set defaults per region. */
  defaultConsent?: DefaultConsent | DefaultConsent[];
  /** Runs after the consent commands and before all others, for example to call `gtag('set', 'url_passthrough', true)`. */
  onBeforeStart?: (gtag: Gtag) => void;
  /** Delays the script. The commands and events until then are queued. By default it loads during hydration. */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

let gtag: Gtag | undefined;

export function initGA({
  gaId,
  gaScriptUrl = 'https://www.googletagmanager.com/gtag/js',
  dataLayerName = 'dataLayer',
  debugMode,
  config,
  defaultConsent,
  onBeforeStart,
  trigger,
  nonce
}: GoogleAnalyticsProps): (() => void) | undefined {
  const url = new URL(gaScriptUrl, document.baseURI);
  url.searchParams.set('id', gaId);
  if (dataLayerName === 'dataLayer') url.searchParams.delete('l');
  else url.searchParams.set('l', dataLayerName);

  const send = createGtag(dataLayerName);
  // Third-party snippets, such as consent banners, expect the global that Google's own snippet defines.
  // It follows the data layer, but a function that another snippet defined stays.
  const globals = window as { gtag?: Gtag };
  if (!globals.gtag || globals.gtag === gtag) globals.gtag = send;
  gtag = send;

  return loadScript(url, { nonce, trigger }, () => {
    startDataLayer(dataLayerName, defaultConsent, onBeforeStart);
    send('js', new Date());
    const fields = debugMode ? { ...config, debug_mode: true } : config;
    if (fields) send('config', gaId, fields);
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
