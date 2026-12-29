<script lang="ts">
  import { onMount } from 'svelte';
  import { Clarity } from 'svelte-third-parties/clarity';

  onMount(() => {
    Clarity.identify('user-1', undefined, '/page', 'Name');
    Clarity.event('early');
  });
</script>
