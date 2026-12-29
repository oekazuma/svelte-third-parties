<script lang="ts">
  import { onMount } from 'svelte';
  import { usePostHog } from 'svelte-third-parties/posthog';

  const posthog = usePostHog();
  const { capture } = posthog;

  let calls = $state(0);

  posthog.capture('First');
  onMount(() => {
    posthog.people.set({ plan: 'pro' });
    capture('Second', { loaded: posthog.__loaded });
    posthog.onFeatureFlags(() => calls++);
    posthog.onFeatureFlags(() => (calls += 100))();
  });
</script>

<output data-testid="calls">{calls}</output>
