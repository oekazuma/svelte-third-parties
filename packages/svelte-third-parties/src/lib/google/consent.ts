import { createGtag, getDataLayer, type Gtag } from './load-script.js';

type ConsentStatus = 'granted' | 'denied';

/** Consent types of [Google consent mode](https://developers.google.com/tag-platform/security/guides/consent). */
export interface ConsentState {
  ad_storage?: ConsentStatus;
  ad_user_data?: ConsentStatus;
  ad_personalization?: ConsentStatus;
  analytics_storage?: ConsentStatus;
  functionality_storage?: ConsentStatus;
  personalization_storage?: ConsentStatus;
  security_storage?: ConsentStatus;
}

export interface DefaultConsent extends ConsentState {
  /** [ISO 3166-2](https://en.wikipedia.org/wiki/ISO_3166-2) codes of the regions this default applies to. */
  region?: string[];
  /** Milliseconds the tags wait for `updateConsent` before they send data. */
  wait_for_update?: number;
}

const startedLayers = new Set<string>();
let choice: ConsentState | undefined;

/** Queues the consent commands and those of `onBeforeStart` before everything that waits in a data layer. */
export function startDataLayer(
  dataLayerName: string,
  defaults: DefaultConsent | DefaultConsent[] = [],
  onBeforeStart?: (gtag: Gtag) => void
): void {
  const layer = getDataLayer(dataLayerName);
  const waiting = layer.length;

  const gtag = createGtag(dataLayerName);
  for (const state of [defaults].flat()) gtag('consent', 'default', state);
  if (choice) gtag('consent', 'update', choice);

  // Registered before the callback, so that a choice it restores with `updateConsent` reaches this layer.
  startedLayers.add(dataLayerName);
  onBeforeStart?.(gtag);

  // The entries move only now, so that an error in the callback does not lose them.
  // A loaded tag replaces `push` and has handled them already. Adding them again would repeat the events.
  if (layer.push === Array.prototype.push) layer.push(...layer.splice(0, waiting));
}

/**
 * Tells Google Analytics and Google Tag Manager what the visitor chose.
 * A component that loads its script later applies the choice too.
 */
export function updateConsent(state: ConsentState): void {
  choice = { ...choice, ...state };
  for (const name of startedLayers) createGtag(name)('consent', 'update', state);
}
