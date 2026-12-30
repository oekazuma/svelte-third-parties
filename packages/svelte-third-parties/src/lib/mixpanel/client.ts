import type { Config, Mixpanel } from 'mixpanel-browser';
import { createClient, toText } from '../client.js';

/**
 * Mixpanel asks for its recorder, and for its rules for flags, only when it needs them. `src` has the name of the file
 * on the CDN of Mixpanel. In the package that of the recorder is a placeholder, so its own loader fails.
 */
function loadPart(src: string, done: () => void): void {
  const part = /targeting/i.test(src)
    ? // @ts-expect-error It has no types
      import('mixpanel-browser/dist/mixpanel-targeting.min.js')
    : // @ts-expect-error It has no types
      import('mixpanel-browser/dist/mixpanel-recorder.min.js');
  part.then(done, (error) => console.error('svelte-third-parties: A part of Mixpanel could not be loaded', error));
}

/** Not documented, so a call must not depend on it. */
interface WithTimers {
  persistence?: {
    set_event_timer?(name: unknown, start: number): void;
    remove_event_timer?(name: unknown): number | undefined;
  };
}

type Run = (client: Mixpanel, args?: unknown[]) => unknown;

/** Keeps the time and the page of a call that waits. Mixpanel itself would take those from the moment it gets it. */
function keepOrigin(path: string, args: unknown[], run: Run): (client: Mixpanel) => void {
  const now = Date.now();
  if (path === 'time_event') {
    return (client) => {
      run(client);
      // `time_event` has no parameter for the start
      (client as unknown as WithTimers).persistence?.set_event_timer?.(args[0], now);
    };
  }
  if (!/^track(_pageview|_with_groups)?$/.test(path)) return run;

  const { title } = document;
  const { href, hostname, pathname, protocol, search } = location;
  const isView = path === 'track_pageview';
  const event = isView ? (args[1] as { event_name?: string } | undefined)?.event_name || '$mp_web_page_view' : args[0];
  return (client) => {
    const moved = location.href !== href;
    const origin = {
      time: now / 1000,
      ...(moved && { $current_url: href }),
      ...(isView && { current_page_title: title }),
      ...(isView &&
        moved && {
          current_domain: hostname,
          current_url_path: pathname,
          current_url_protocol: protocol,
          current_url_search: search
        })
    };
    // Mixpanel measures the time since `time_event` until now
    const { persistence } = client as unknown as WithTimers;
    const start = persistence?.remove_event_timer?.(event);
    if (start !== undefined) persistence?.set_event_timer?.(event, start + Date.now() - now);
    const index = isView ? 0 : 1;
    run(client, Object.assign([...args], { [index]: { ...origin, ...(args[index] as object | undefined) } }));
  };
}

/** What a function for flags answers without flags. */
function getFallback(name: string, fallback: unknown): unknown {
  if (name.startsWith('get_all_variants')) return new Map();
  if (name.startsWith('is_enabled')) return fallback ?? false;
  if (name === 'are_flags_ready') return false;
  return name.startsWith('get_variant') ? fallback : undefined;
}

const { init, whenLoaded, createStandIn } = createClient<Mixpanel, Config>({
  name: 'Mixpanel',
  library: 'mixpanel-browser',
  keyProp: 'token',
  needs: 'a token or an instance in mixpanel',
  async load() {
    // Not `mixpanel-browser` itself, because that contains the recorder and has three times the size
    // @ts-expect-error It has no types
    const { init_as_module } = await import('mixpanel-browser/src/mixpanel-core.js');
    return (token, config) => {
      const mixpanel: Mixpanel = init_as_module(loadPart);
      mixpanel.init(token, config!);
      return mixpanel;
    };
  },
  update(client, config, former) {
    const changed = { ...config };
    // With one of them, also with the same value as before, Mixpanel counts the page again
    for (const key of ['autocapture', 'record_heatmap_data'] as const) {
      if (toText(config[key]) === toText(former?.[key])) delete changed[key];
    }
    client.set_config(changed);
  },
  call(path, args, run): unknown {
    // It returns an object with functions of its own
    if (path === 'get_group') return createStandIn(run, 'group');
    const [part, name] = path.split('.');
    if (part === 'flags' && name) {
      const fallback = getFallback(name, args[1]);
      if (name === 'are_flags_ready' || name.endsWith('_sync')) return fallback;
      return new Promise((resolve) => {
        whenLoaded(
          (client) => {
            try {
              resolve(run(client));
            } catch (error) {
              console.error(error);
              resolve(fallback);
            }
          },
          () => resolve(fallback)
        );
      });
    }
    if (typeof window !== 'undefined') whenLoaded(keepOrigin(path, args, run));
  }
});

export { init as initMixpanel };

/**
 * The functions of [Mixpanel](https://docs.mixpanel.com/docs/tracking-methods/sdks/javascript), also for code outside of
 * components. It belongs to the `MixpanelProvider` with a `token`. The calls from before Mixpanel has loaded wait for it.
 */
export const mixpanel: Mixpanel = createStandIn((client) => client);
