import { untrack } from 'svelte';
import { waitFor, type LoadTrigger } from './load-script.js';

// oxlint-disable-next-line typescript/no-explicit-any
type Any = any;

interface Service<Client, Config> {
  name: string;
  /** The package of its library. */
  library: string;
  /** The prop of the provider with the key. */
  keyProp: string;
  /** What the provider needs, for the message when it is missing. */
  needs: string;
  /** Loads the library, and returns what starts it. */
  load(): Promise<(key: string, config: Partial<Config> | undefined) => Client>;
  /** `former` has only what JSON can hold. */
  update(client: Client, config: Partial<Config>, former: Partial<Config> | undefined): void;
  /** Answers a call from before the client is there. `path` is for example `people.set`, and `run` makes the call. */
  call(path: string, args: Any[], run: (client: Client, args?: Any[]) => unknown): unknown;
}

/** JSON has no regular expressions, which some settings are. */
export const toText = (value: unknown) =>
  JSON.stringify(value, (_, part) => (part instanceof RegExp ? String(part) : part)) ?? '';

function getMember(target: Any, key: PropertyKey) {
  const value = target?.[key];
  return typeof value === 'function' ? value.bind(target) : value;
}

/** Loads the library of a service once for all of its providers, and has a stand-in for the client until then. */
export function createClient<Client extends object, Config extends object>(service: Service<Client, Config>) {
  let client: Client | undefined;
  /** What waits for the client, with what runs when none comes. There is a list only while a provider loads it. */
  let waiting: Map<(client: Client) => void, (() => void) | undefined> | undefined;
  /** Whether the page has had a provider. */
  let known = false;
  let settings: { key: string; config: Partial<Config> | undefined; text: string } | undefined;
  let loading = false;
  /** How many providers wait for their trigger. */
  let pending = 0;

  /** Runs `callback` when the client is there, and `never` when no provider loads it. Returns a function that cancels it. */
  function whenLoaded(callback: (client: Client) => void, never?: () => void): () => void {
    if (client) callback(client);
    else if (waiting) waiting.set(callback, never);
    else never?.();
    return () => waiting?.delete(callback);
  }

  function endWaiting(): void {
    const callbacks = waiting;
    waiting = undefined;
    for (const [callback, never] of callbacks ?? []) {
      try {
        if (client) callback(client);
        else never?.();
      } catch (error) {
        console.error(error);
      }
    }
  }

  async function load(): Promise<void> {
    // Another provider can have been faster
    if (!settings || loading || client) return;
    loading = true;
    try {
      const start = await service.load();
      client = start(settings.key, settings.config);
    } catch (error) {
      settings = undefined;
      console.error(`svelte-third-parties: ${service.library} could not be loaded`, error);
    }
    loading = false;
    endWaiting();
  }

  /** Starts the service, or gives it a new config. Returns a function that cancels a start that still waits for its trigger. */
  function init(
    key: string | undefined,
    config: Partial<Config> | undefined,
    trigger: LoadTrigger | undefined
  ): (() => void) | undefined {
    known = true;
    if (!key) {
      console.warn(`svelte-third-parties: ${service.name}Provider needs ${service.needs}`);
      return;
    }
    const text = toText(config);
    if (settings) {
      if (key !== settings.key) {
        console.warn(`svelte-third-parties: ${service.name}Provider keeps the first ${service.keyProp}`);
      }
      if (text !== settings.text) {
        // From the text, because a page can also change values in the object that it has passed
        const former = settings.text ? (JSON.parse(settings.text) as Partial<Config>) : undefined;
        settings = { ...settings, config, text };
        if (config) untrack(() => client && service.update(client, config, former));
      }
    } else {
      settings = { key, config, text };
      waiting ??= new Map();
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
      // With a new config the provider starts again at once, and the calls go on waiting
      queueMicrotask(() => {
        if (!settings) endWaiting();
      });
    };
  }

  /** Stands in for what `find` returns, from before the client is there. */
  function createStandIn(find: (client: Client) => Any, path = ''): Any {
    return new Proxy(() => {}, {
      get(_, key) {
        if (client) return getMember(find(client), key);
        if (key === '__loaded') return false;
        // `await` looks for `then`, and the console for symbols
        if (typeof key === 'symbol' || key === 'then') return undefined;
        return createStandIn((client) => getMember(find(client), key), path ? `${path}.${key}` : key);
      },
      apply(_, __, args) {
        const run = (client: Client, changed = args) => find(client)(...changed);
        if (client) return run(client);
        if (!known && typeof window !== 'undefined') {
          console.warn(`svelte-third-parties: ${service.name} has not been initialized`);
        }
        return service.call(path, args, run);
      }
    });
  }

  return { init, whenLoaded, createStandIn, getClient: () => client };
}
