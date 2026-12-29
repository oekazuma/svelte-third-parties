import type { LoadTrigger } from '../load-script.js';
import { createTracker } from '../tracker.js';

type Payload = Record<string, unknown>;

/** The [options of the tracker](https://umami.is/docs/tracker-configuration). Read once, when the script loads. */
export interface UmamiOptions {
  /** ID of your website in Umami. */
  websiteId: string;
  /** Where to send the data, if not to the server of the script. */
  hostUrl?: string;
  /** Hostnames to track. On all others nothing is sent. */
  domains?: string | string[];
  /** Tag for everything that is sent, to filter by in Umami. */
  tag?: string;
  /** ID for the visitor. After a login without a new page call `umami.identify()` instead. */
  distinctId?: string;
  /** With `false` you send page views and clicks yourself. */
  autoTrack?: boolean;
  /** With `false` you send only the page views yourself. */
  autoPageview?: boolean;
  /** Leaves the query out of the addresses. */
  excludeSearch?: boolean;
  /** Leaves the hash out of the addresses. */
  excludeHash?: boolean;
  /** Sends nothing when the browser asks not to be tracked. */
  doNotTrack?: boolean;
  /** Collects Core Web Vitals. */
  performance?: boolean;
  /** Collects errors. `umami.captureException()` needs it too. */
  errors?: boolean;
  /** Version of your app, for the errors. */
  release?: string;
  /** Environment of your app, for the errors. Defaults to `production`. */
  environment?: string;
  /** Another value starts new sessions. */
  salt?: string;
  /** Starts new sessions at these intervals. */
  saltRotation?: 'hourly' | 'daily' | 'weekly' | 'monthly';
  /** Whether requests carry cookies, which a proxy of your own may need. */
  fetchCredentials?: RequestCredentials;
}

export interface UmamiProps extends UmamiOptions {
  /** URL of the script of your own instance. Defaults to that of Umami Cloud. */
  src?: string;
  /**
   * Runs before anything is sent. Return the payload, also a changed one, or `null` to send nothing. An asynchronous
   * function needs Umami 3. Instances before 2.18 ignore it and send everything.
   */
  beforeSend?: (
    type: string,
    payload: Payload
  ) => Payload | null | undefined | false | Promise<Payload | null | undefined | false>;
  /** Delays the script. The events until then wait. By default it loads during hydration. */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

interface Track {
  /** Sends a page view. */
  (): Promise<void>;
  /** Sends an event. Its name may have up to 50 characters. */
  (eventName: string, data?: Payload): Promise<void>;
  /** Sends exactly this payload. */
  (payload: Payload): Promise<void>;
  /** Sends what the function makes of the usual payload. Without a `name` it is a page view. */
  (change: (payload: Payload) => Payload): Promise<void>;
}

interface Identify {
  /** Gives the visitor an ID, and data if you like. */
  (id: string, data?: Payload): Promise<void>;
  /** Adds data to the visitor. */
  (data: Payload): Promise<void>;
}

interface Umami {
  track: Track;
  identify: Identify;
  /** Reports an error that your code has caught. Needs the option `errors`. */
  captureException: (
    error: unknown,
    options?: { release?: string; environment?: string; tags?: Record<string, string>; fingerprint?: string[] }
  ) => Promise<void>;
}

const BEFORE_SEND = '__svelteThirdPartiesUmamiBeforeSend';

const getUmami = () => (globalThis as { umami?: Partial<Record<keyof Umami, (...args: unknown[]) => unknown>> }).umami;

const tracker = createTracker('Umami', () => Boolean(getUmami()));

export function initUmami({
  src = 'https://cloud.umami.is/script.js',
  beforeSend,
  trigger,
  nonce,
  ...options
}: UmamiProps): () => void {
  tracker.announce();
  // Umami takes only the name of a global function. It stays when the component goes, because Umami goes on too.
  Object.assign(window, { [BEFORE_SEND]: beforeSend });

  // Not `window.umamiConfig`, which instances before 3.5 do not read. The name of the function is there also without a
  // function, because Umami reads it only once, and one can come later.
  const attributes: Record<string, unknown> = { nonce, 'data-before-send': BEFORE_SEND };
  for (const [name, value] of Object.entries(options)) {
    attributes[`data-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`] = value;
  }
  return tracker.load('script[data-website-id]', new URL(src, document.baseURI), attributes, trigger);
}

const call =
  (method: keyof Umami) =>
  async (...args: unknown[]) => {
    if (!getUmami()) await tracker.settled();
    await getUmami()?.[method]?.(...args);
  };

/**
 * The functions of Umami. Calls from before the script wait for it. When something blocks the script, they do nothing.
 */
export const umami: Umami = {
  track: call('track'),
  identify: call('identify'),
  captureException: call('captureException')
};
