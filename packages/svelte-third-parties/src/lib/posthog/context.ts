import type { BootstrapConfig, PostHog } from 'posthog-js';
import { getContext, setContext } from 'svelte';
import { posthog } from './client.js';

interface Provider {
  /** What the page gets. It is there from the start. */
  readonly posthog: PostHog;
  /** The client, when its flags can be read. Reading it follows the flags. */
  readonly client: PostHog | undefined;
  readonly bootstrap: BootstrapConfig | undefined;
}

const PROVIDER = Symbol('posthog');

export const setProvider = (provider: Provider) => setContext(PROVIDER, provider);

export function getProvider(name: string): Provider {
  const provider = getContext<Provider | undefined>(PROVIDER);
  if (!provider) throw new Error(`svelte-third-parties: ${name} has to be inside of PostHogProvider`);
  return provider;
}

/**
 * Gives access to the functions of [PostHog](https://posthog.com/docs/libraries/js): to the client that
 * `PostHogProvider` has got, and otherwise to `posthog`.
 * Call it during the initialization of a component.
 */
export const usePostHog = (): PostHog => getContext<Provider | undefined>(PROVIDER)?.posthog ?? posthog;
