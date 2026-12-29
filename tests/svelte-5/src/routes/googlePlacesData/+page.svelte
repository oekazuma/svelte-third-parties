<script lang="ts">
  import { APIProvider } from 'svelte-third-parties/google-maps';
  import PlaceSearch from '../../lib/PlaceSearch.svelte';

  let shown = $state(true);
  let errors = $state<string[]>([]);
  const fail = (error: unknown) => errors.push((error as Error).message);
</script>

<button onclick={() => (shown = false)}>Remove</button>
<output>{errors.join(', ')}</output>
<APIProvider apiKey="KEY" onError={fail}>
  {#if shown}<PlaceSearch />{/if}
</APIProvider>
