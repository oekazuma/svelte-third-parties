<script lang="ts">
  import { onMount } from 'svelte';
  import { usePlausible } from 'svelte-third-parties/plausible';

  let { onEnd }: { onEnd: (result: unknown) => void } = $props();
  const plausible = usePlausible();

  onMount(() => plausible('Early', { callback: onEnd }));
</script>

<p>Children</p>
