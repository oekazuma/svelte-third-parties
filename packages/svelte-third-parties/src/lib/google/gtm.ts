import { startDataLayer, type DefaultConsent } from './consent.js';
import { getDataLayer, type Gtag } from './data-layer.js';
import { loadScript, type LoadTrigger } from '../load-script.js';

interface GoogleTagManagerBaseProps {
  /** Object to push to the data layer before the container loads. */
  dataLayer?: Record<string, unknown>;
  /** Name of the data layer. Defaults to `dataLayer`. */
  dataLayerName?: string;
  /** Value of the `gtm_auth` parameter for environment snippets. */
  auth?: string;
  /** Value of the `gtm_preview` parameter for environment snippets. */
  preview?: string;
  /** Consent to assume until `updateConsent` is called. Pass an array to set defaults per region. */
  defaultConsent?: DefaultConsent | DefaultConsent[];
  /** Runs after the consent commands and before all others, for example to call `gtag('set', 'url_passthrough', true)`. */
  onBeforeStart?: (gtag: Gtag) => void;
  /** Delays the script. The commands and events until then are queued. By default it loads during hydration. */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

export type GoogleTagManagerProps = GoogleTagManagerBaseProps &
  (
    | {
        /** Your GTM container ID. Usually starts with `GTM-`. */
        gtmId: string;
        /** GTM script URL. Defaults to `https://www.googletagmanager.com/gtm.js`. */
        gtmScriptUrl?: string;
      }
    | {
        /** Can be omitted when `gtmScriptUrl` is set. */
        gtmId?: string;
        /** GTM script URL, such as the path of a Google tag gateway. */
        gtmScriptUrl: string;
      }
  );

let currentDataLayerName = 'dataLayer';

export function initGTM({
  gtmId,
  gtmScriptUrl = 'https://www.googletagmanager.com/gtm.js',
  dataLayerName = 'dataLayer',
  auth,
  preview,
  dataLayer,
  defaultConsent,
  onBeforeStart,
  trigger,
  nonce
}: GoogleTagManagerProps): (() => void) | undefined {
  const url = new URL(gtmScriptUrl, document.baseURI);
  if (gtmId) url.searchParams.set('id', gtmId);
  if (dataLayerName === 'dataLayer') url.searchParams.delete('l');
  else url.searchParams.set('l', dataLayerName);
  if (auth) url.searchParams.set('gtm_auth', auth);
  if (preview) {
    url.searchParams.set('gtm_preview', preview);
    url.searchParams.set('gtm_cookies_win', 'x');
  }

  currentDataLayerName = dataLayerName;

  return loadScript(url, { nonce, trigger }, () => {
    startDataLayer(dataLayerName, defaultConsent, onBeforeStart);
    const layer = getDataLayer(dataLayerName);
    // copied because GTM writes `gtm.uniqueEventId` to the objects it processes
    if (dataLayer) layer.push({ ...dataLayer });
    layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  });
}

/** Pushes an object to the data layer. Events sent before GTM has loaded are queued. */
export function sendGTMEvent(data: object, dataLayerName = currentDataLayerName): void {
  getDataLayer(dataLayerName).push(data);
}
