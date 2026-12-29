import type { PostHog, PostHogConfig } from 'posthog-js';
import { untrack } from 'svelte';
import { waitFor, type LoadTrigger } from '../load-script.js';

let client: PostHog | undefined;
/** What waits for the client. There is a list only while a provider loads it. */
let waiting: Set<(client: PostHog) => void> | undefined;
/** Whether the page has had a provider. */
let known = false;
let settings: { apiKey: string; options: Partial<PostHogConfig> | undefined; text: string } | undefined;
let loading = false;
/** How many providers wait for their trigger. */
let pending = 0;

/** Runs `callback` when the client is there, and never when no provider loads it. Returns a function that cancels it. */
export function whenLoaded(callback: (client: PostHog) => void): () => void {
  if (client) callback(client);
  else waiting?.add(callback);
  return () => waiting?.delete(callback);
}

export const getClient = () => client;

async function load(): Promise<void> {
  // Another provider can have been faster
  if (!settings || loading || client) return;
  loading = true;
  try {
    // Only here, because `posthog-js` has 120 kB, and on the server its functions can be missing.
    const { default: loaded } = await import('posthog-js');
    loaded.init(settings.apiKey, settings.options);
    client = loaded;
  } catch (error) {
    settings = undefined;
    console.error('svelte-third-parties: posthog-js could not be loaded', error);
  }
  loading = false;
  const callbacks = waiting;
  waiting = undefined;
  if (!client) return;
  for (const callback of callbacks ?? []) {
    try {
      callback(client);
    } catch (error) {
      console.error(error);
    }
  }
}

/** Starts PostHog, or gives it new options. Returns a function that cancels a start that still waits for its trigger. */
export function initPostHog(
  apiKey: string | undefined,
  options: Partial<PostHogConfig> | undefined,
  trigger: LoadTrigger | undefined
): (() => void) | undefined {
  known = true;
  if (!apiKey) {
    console.warn('svelte-third-parties: PostHogProvider needs an apiKey or a client');
    return;
  }
  // JSON has no regular expressions, which some options are
  const text = JSON.stringify(options, (_, value) => (value instanceof RegExp ? String(value) : value)) ?? '';
  if (settings) {
    if (apiKey !== settings.apiKey) {
      console.warn('svelte-third-parties: PostHogProvider keeps the first apiKey');
    }
    if (text !== settings.text) {
      settings = { ...settings, options, text };
      if (options) untrack(() => client?.set_config(options));
    }
  } else {
    settings = { apiKey, options, text };
    waiting ??= new Set();
  }
  if (loading || client) return;
  if (!trigger) {
    void load();
    return;
  }

  pending++;
  const cancel = waitFor(trigger, () => void load());
  return () => {
    cancel();
    pending--;
    if (pending || loading || client) return;
    settings = undefined;
    // With new options the provider starts again at once, and the calls go on waiting
    queueMicrotask(() => {
      if (!settings) waiting = undefined;
    });
  };
}

/** Keeps the time and the page of an event that waits. PostHog itself would take those from the moment it sends it. */
function keepOrigin([event, properties, options]: Parameters<PostHog['capture']>) {
  const timestamp = new Date();
  const { href, origin, pathname, search, hash } = location;
  return (client: PostHog) => {
    // These options work only for an address that PostHog reads by itself
    const { mask_personal_data_properties: masked, disable_capture_url_hashes: withoutHash } = client.config;
    const page = location.href !== href && {
      $pathname: pathname,
      $current_url: origin + pathname + (masked ? '' : search) + (withoutHash ? '' : hash)
    };
    return client.capture(event, { ...page, ...properties }, { timestamp, ...options });
  };
}

// oxlint-disable-next-line typescript/no-explicit-any
type Any = any;

/**
 * Stands in for the client, or for a part such as `people`, from before it has loaded. The calls wait for the client.
 * They return nothing, except for `on…`, which returns a function that ends the listening.
 */
function createStandIn(path: PropertyKey[]): PostHog {
  return new Proxy(() => {}, {
    get(_, name) {
      if (client) {
        const target = path.reduce((part: Any, key) => part?.[key], client);
        const value = target?.[name];
        return typeof value === 'function' ? value.bind(target) : value;
      }
      if (name === '__loaded') return false;
      // `await` looks for `then`, and the console for symbols
      if (typeof name === 'symbol' || name === 'then') return undefined;
      return createStandIn([...path, name]);
    },
    apply(_, __, args) {
      let result: unknown;
      const capture = waiting && path.join() === 'capture' && keepOrigin(args as Parameters<PostHog['capture']>);
      const cancel = whenLoaded((client) => {
        const target = path.slice(0, -1).reduce((part: Any, key) => part?.[key], client);
        result = capture ? capture(client) : target[path.at(-1)!](...args);
      });
      if (!known && typeof window !== 'undefined') {
        console.warn('svelte-third-parties: PostHog has not been initialized');
      }
      if (client || !/^on([A-Z]|$)/.test(String(path.at(-1)))) return result;
      return () => {
        cancel();
        if (typeof result === 'function') result();
      };
    }
  }) as unknown as PostHog;
}

/**
 * The functions of [PostHog](https://posthog.com/docs/libraries/js), also for code outside of components. It belongs to
 * the `PostHogProvider` with an `apiKey`. Before PostHog has loaded, they return nothing, and the calls wait for it.
 */
export const posthog = createStandIn([]);
