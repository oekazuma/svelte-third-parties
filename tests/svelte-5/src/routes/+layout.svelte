<script lang="ts">
  import { onMount } from 'svelte';

  let { children } = $props();

  // the tests wait for this before they click
  onMount(() => {
    document.body.dataset.hydrated = '';
  });
</script>

{@render children()}
