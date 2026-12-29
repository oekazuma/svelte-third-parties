import type { Cluster } from '@googlemaps/markerclusterer';
import { requestScript } from '../load-script.js';

export interface ApiOptions {
  /** [API key](https://developers.google.com/maps/documentation/javascript/get-api-key). Visitors can see it, so restrict it to your site. */
  apiKey: string;
  /** Version or release channel of the API, such as `weekly` or `quarterly`. */
  version?: string;
  /** Language of the labels and controls. By default Google uses the language of the browser. */
  language?: string;
  region?: string;
  /** Libraries to load together with the API, such as `marker`. The components load what they need by themselves. */
  libraries?: string[];
  authReferrerPolicy?: 'origin';
  /** Number from 0 to 999 that separates the usage in the reports of Google. */
  channel?: number;
}

interface PageGlobals {
  google?: { maps?: { importLibrary?: unknown; __ib__?: () => void } };
  gm_authFailure?: () => void;
}

/** A page can load the API only once, whatever the options are. */
let current: { url: string; ready: Promise<void> } | undefined;

/** Set when Google does not accept the key, which leaves the API useless until the page is loaded again. */
let rejection: Error | undefined;

/** Resolves when `google.maps.importLibrary` exists. */
export function loadMapsApi(options: ApiOptions, nonce?: string): Promise<void> {
  if (rejection) return Promise.reject(rejection);

  const url = new URL('https://maps.googleapis.com/maps/api/js');
  const params = {
    key: options.apiKey,
    v: options.version,
    language: options.language,
    region: options.region,
    libraries: options.libraries?.join(),
    auth_referrer_policy: options.authReferrerPolicy,
    channel: options.channel,
    loading: 'async',
    callback: 'google.maps.__ib__'
  };
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(name, String(value));
  }

  if (current && current.url !== url.href) {
    console.warn(
      'svelte-third-parties: this page has already loaded Google Maps with other options. They stay in use until the page is loaded again.'
    );
  }
  if (!current) {
    const ready = prepareMaps(url, nonce);
    current = { url: url.href, ready };
    // So that the next component tries again
    ready.catch(() => (current = undefined));
  }
  return current.ready;
}

async function prepareMaps(url: URL, nonce?: string) {
  const page = window as unknown as PageGlobals;
  const maps = ((page.google ??= {}).maps ??= {});
  // The page may load the API in its own way too.
  if (!maps.importLibrary) {
    await new Promise<void>((resolve, reject) => {
      // The script only prepares the API. `importLibrary` does not exist before this call.
      maps.__ib__ = resolve;
      requestScript(url, { nonce }).catch((cause) =>
        reject(new Error('svelte-third-parties: Google Maps did not load', { cause }))
      );
    });
  }
}

export const importLibrary = <Name extends keyof google.maps.ImportLibraryMap>(name: Name) =>
  google.maps.importLibrary(name);
export const importMarker = () => google.maps.importLibrary('marker') as Promise<google.maps.MarkerLibrary>;

let rejectionListeners: Set<(error: Error) => void> | undefined;

/** Google reports a key that it does not accept only through a global function. */
export function onKeyRejected(listener: (error: Error) => void): () => void {
  if (!rejectionListeners) {
    const listeners = (rejectionListeners = new Set());
    const page = window as unknown as PageGlobals;
    const previous = page.gm_authFailure;
    page.gm_authFailure = () => {
      const error = (rejection = new Error('svelte-third-parties: Google Maps did not accept the API key'));
      // Each on its own, so that a handler that throws does not stop the others
      for (const listener of listeners) queueMicrotask(() => listener(error));
      previous?.();
    };
  }
  const listeners = rejectionListeners.add(listener);
  return () => listeners.delete(listener);
}

export const createInfoWindow = (options: google.maps.InfoWindowOptions) => new google.maps.InfoWindow(options);
export const createCircle = (options: google.maps.CircleOptions) => new google.maps.Circle(options);
export const createPolygon = (options: google.maps.PolygonOptions) => new google.maps.Polygon(options);
export const createPolyline = (options: google.maps.PolylineOptions) => new google.maps.Polyline(options);
export const createRectangle = (options: google.maps.RectangleOptions) => new google.maps.Rectangle(options);

/** Above the other markers, as the default cluster of the library. */
export const createClusterMarker = (map: google.maps.Map, { position, count }: Cluster, content: HTMLElement) =>
  new google.maps.marker.AdvancedMarkerElement({
    map,
    position,
    content,
    zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count
  });

export const createSize = ([width, height]: [number, number]) => new google.maps.Size(width, height);

/** The events that Google has for dragging a marker do not contain the position. */
export const createDragEvent = (
  marker: google.maps.marker.AdvancedMarkerElement,
  domEvent: Event
): google.maps.MapMouseEvent => ({
  domEvent,
  latLng: marker.position && new google.maps.LatLng(marker.position),
  stop: () => domEvent.stopPropagation()
});

export const removeListeners = (target: object) => google.maps.event.clearInstanceListeners(target);
