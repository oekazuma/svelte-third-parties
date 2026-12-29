<script lang="ts">
  import { usePostHog } from 'svelte-third-parties/posthog';

  const posthog = usePostHog();
</script>

<button onclick={() => posthog.capture('Click', { id: posthog.get_distinct_id() })}>Capture</button>
