<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import { sendGAEvent } from 'svelte-third-parties/google';

  onMount(() => sendGAEvent('event', 'mounted', { page: 'ga' }));
</script>

<h1>GA</h1>

<a href={resolve('/')}>Top</a>
