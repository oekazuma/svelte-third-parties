<script lang="ts">
  import { useMixpanel } from 'svelte-third-parties/mixpanel';

  const mixpanel = useMixpanel();
</script>

<button onclick={() => mixpanel.track('Click', { id: mixpanel.get_distinct_id() })}>Track</button>
