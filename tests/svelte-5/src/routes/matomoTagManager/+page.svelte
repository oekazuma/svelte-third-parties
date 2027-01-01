<script lang="ts">
  import { page } from '$app/state';
  import { MatomoTagManager, pushTagManager } from 'svelte-third-parties/matomo';

  const container = page.url.searchParams.has('url')
    ? { containerUrl: 'https://cdn.matomo.cloud/example.matomo.cloud/container_MADEUP.js' }
    : { url: 'https://matomo.example.com/', containerId: 'MADEUP' };
  const trigger = page.url.searchParams.has('later') ? ('interaction' as const) : undefined;

  let shown = $state(!page.url.searchParams.has('off'));

  // This also runs on the server
  pushTagManager({ plan: 'pro' });
</script>

{#if shown}
  <MatomoTagManager {...container} {trigger} nonce="abc" />
{/if}

<button onclick={() => pushTagManager({ event: 'sign-up' })}>Sign up</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
