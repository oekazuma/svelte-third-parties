<script lang="ts">
  import { onMount } from 'svelte';
  import { trackEvent } from 'svelte-third-parties/fathom';

  onMount(() => trackEvent('Early'));
</script>
