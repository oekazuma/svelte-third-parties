<script lang="ts">
  import { onMount } from 'svelte';
  import { sendEvent } from 'svelte-third-parties/matomo';

  onMount(() => sendEvent({ category: 'Page', action: 'Early' }));
</script>
