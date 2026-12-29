<script lang="ts">
  import { onMount } from 'svelte';
  import { umami } from 'svelte-third-parties/umami';

  onMount(() => {
    umami.identify('user-1', { plan: 'pro' });
    umami.track('Early', { a: 1 });
  });
</script>
