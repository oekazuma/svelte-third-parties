import type { PostHog, PostHogConfig } from 'posthog-js';
import { createClient } from '../client.js';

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
    client.capture(event, { ...page, ...properties }, { timestamp, ...options });
  };
}

const { init, whenLoaded, getClient, createStandIn } = createClient<PostHog, PostHogConfig>({
  name: 'PostHog',
  library: 'posthog-js',
  keyProp: 'apiKey',
  needs: 'an apiKey or a client',
  async load() {
    // Only here, because `posthog-js` has 120 kB, and on the server its functions can be missing.
    const { default: posthog } = await import('posthog-js');
    return (apiKey, options) => {
      posthog.init(apiKey, options);
      return posthog;
    };
  },
  update: (client, options) => client.set_config(options),
  // The calls return nothing, except for `on…`, which returns a function that ends the listening
  call(path, args, run) {
    const listens = /(^|\.)on([A-Z]|$)/.test(path);
    if (typeof window === 'undefined') return listens ? () => {} : undefined;
    if (!listens) {
      whenLoaded(path === 'capture' ? keepOrigin(args as Parameters<PostHog['capture']>) : run);
      return;
    }
    let stop: unknown;
    const cancel = whenLoaded((client) => (stop = run(client)));
    return () => {
      cancel();
      if (typeof stop === 'function') stop();
    };
  }
});

export { getClient, init as initPostHog, whenLoaded };

/**
 * The functions of [PostHog](https://posthog.com/docs/libraries/js), also for code outside of components. It belongs to
 * the `PostHogProvider` with an `apiKey`. Before PostHog has loaded, they return nothing, and the calls wait for it.
 */
export const posthog: PostHog = createStandIn((client) => client);
