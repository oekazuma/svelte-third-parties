import type { HTMLScriptAttributes } from 'svelte/elements';
import { isOnPage, type LoadTrigger } from '../load-script.js';
import { createTracker } from '../tracker.js';

type Properties = Record<string, unknown>;

export interface PlausibleInit {
  /**
   * [Custom properties](https://plausible.io/docs/custom-props/introduction) for every page view and event. A function
   * runs for each of them, so it can return values that change.
   */
  customProperties?: Properties | ((eventName: string) => Properties);
  /** URL that receives the events, for example that of a proxy. */
  endpoint?: string;
  /** Counts [downloads](https://plausible.io/docs/file-downloads-tracking), of all usual types of files or only of these. */
  fileDownloads?: boolean | { fileExtensions: string[] };
  /** Counts clicks on links to [other sites](https://plausible.io/docs/outbound-link-click-tracking). */
  outboundLinks?: boolean;
  /** Counts [forms](https://plausible.io/docs/form-submissions-tracking) that are sent. */
  formSubmissions?: boolean;
  /**
   * Counts a change of the [hash](https://plausible.io/docs/hash-based-routing) as a page view, in place of one of the
   * path.
   */
  hashBasedRouting?: boolean;
  /** Set it to `false` to send the page views yourself with `plausible('pageview')`. */
  autoCapturePageviews?: boolean;
  /** Counts visits on `localhost` too. */
  captureOnLocalhost?: boolean;
  /** Set it to `false` for no warnings of Plausible in the console. */
  logging?: boolean;
  /** Changes what is sent. Return `null` to send nothing. */
  transformRequest?: (payload: Properties) => Properties | null | undefined;
}

export interface PlausibleProps {
  /** URL of the script from the settings of your site in Plausible, such as `https://plausible.io/js/pa-XXXXX.js`. */
  src: string;
  /** Options for `plausible.init()`. Read once, when the component is first rendered. */
  init?: PlausibleInit;
  /** With `false` nothing is loaded. It does not stop a script that has run already. Defaults to `true`. */
  enabled?: boolean;
  /** Hash of the script, for [Subresource Integrity](https://developer.mozilla.org/docs/Web/Security/Subresource_Integrity). */
  integrity?: string;
  /** Other attributes for the script element. */
  scriptProps?: Omit<HTMLScriptAttributes, 'src' | 'children'> & { [attribute: `data-${string}`]: unknown };
  /** Delays the script. The events until then wait. By default it loads during hydration. */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

interface EventOptions {
  /** Amount for [revenue goals](https://plausible.io/docs/ecommerce-revenue-tracking). */
  revenue?: { currency: string; amount: number };
  /** Address to report in place of that of the page. */
  u?: string;
  /** `false` keeps a visit with only this event a bounce. */
  interactive?: boolean;
  /** Runs when the event has been sent. It also runs when Plausible is blocked, then without a result. */
  callback?: (result?: { status?: number; error?: unknown }) => void;
}

type IsAny<T> = 0 extends 1 & T ? true : false;
type Rest<Events, Name extends keyof Events> =
  IsAny<Events> extends true
    ? [options?: EventOptions & { props?: Properties }]
    : [Events[Name]] extends [never]
      ? [options?: EventOptions]
      : [options: EventOptions & { props: Events[Name] }];

interface Plausible {
  (eventName: string, options?: EventOptions): void;
  /** The options, and the events, that wait for the script. */
  o?: PlausibleInit;
  q?: unknown[];
}

const getPlausible = () => (globalThis as { plausible?: Plausible }).plausible;

// Self-hosted versions before 3.1 leave no mark when they have run. The function of every version has two parameters,
// while the one that collects events until then, which many pages have in their HTML, reads `arguments`.
const hasRun = () => Boolean(getPlausible()?.length);

const tracker = createTracker('Plausible', hasRun);

export function initPlausible({
  src,
  init,
  enabled = true,
  integrity,
  scriptProps,
  trigger,
  nonce
}: PlausibleProps): (() => void) | undefined {
  tracker.announce();
  if (!enabled) return;

  const url = new URL(src, document.baseURI);
  if (!hasRun() && !isOnPage(url)) {
    const collect: Plausible = (...event) => void (collect.q ??= []).push(event);
    const plausible = ((window as { plausible?: Plausible }).plausible ??= collect);
    // Without options Plausible does not start. It writes its defaults into the object, so it gets a copy.
    plausible.o ??= { ...init };
  }

  const crossorigin = integrity && 'anonymous';
  return tracker.load(`script[src="${url.href}"]`, url, { nonce, integrity, crossorigin, ...scriptProps }, trigger);
}

async function send(eventName: string, options?: EventOptions) {
  if (!hasRun()) await tracker.settled();
  if (hasRun()) getPlausible()?.(eventName, options);
  else options?.callback?.();
}

/**
 * Returns the function that sends events, for example `plausible('Signup', { props: { plan: 'pro' } })`.
 * With the type of your events, `usePlausible<{ Signup: { plan: string }; Left: never }>()`, it checks their names and
 * properties.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export const usePlausible = <Events extends Record<string, Properties> = any>() =>
  send as <Name extends keyof Events & string>(eventName: Name, ...rest: Rest<Events, Name>) => void;
