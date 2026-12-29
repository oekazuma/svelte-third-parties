<script lang="ts">
  import { getClient, initPostHog, posthog, whenLoaded } from './client.js';
  import { setProvider } from './context.js';
  import type { PostHogProviderProps } from './types.js';

  let { apiKey, options, client, trigger, children }: PostHogProviderProps = $props();

  // A new value each time the flags can have changed. There is none on the server, where `client` cannot be used.
  let changed = $state.raw<object>();

  setProvider({
    get posthog() {
      return (typeof window !== 'undefined' && client) || posthog;
    },
    get client() {
      return changed && (client ?? getClient());
    },
    get bootstrap() {
      return options?.bootstrap ?? client?.config?.bootstrap;
    }
  });

  // Not `onMount`: children run theirs before this component, so their calls would come before the start.
  $effect.pre(() => {
    const cancelStart = client ? undefined : initPostHog(apiKey, options, trigger);

    const update = () => (changed = {});
    let stop: (() => void) | undefined;
    const start = (loaded: NonNullable<typeof client>) => {
      stop = loaded.onFeatureFlags(update);
      // For the flags of the last visit, which PostHog does not report
      update();
    };
    const cancel = client ? start(client) : whenLoaded(start);
    return () => {
      cancelStart?.();
      cancel?.();
      stop?.();
    };
  });
</script>

{@render children?.()}
