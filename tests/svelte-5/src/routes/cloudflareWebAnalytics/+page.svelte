<script lang="ts">
  import { page } from '$app/state';
  import { CloudflareWebAnalytics } from 'svelte-third-parties/cloudflare-web-analytics';

  const trigger = page.url.searchParams.has('later') ? ('interaction' as const) : undefined;
  const spa = page.url.searchParams.has('first') ? false : undefined;

  let shown = $state(!page.url.searchParams.has('off'));
</script>

{#if shown}
  <CloudflareWebAnalytics token="made-up" {spa} {trigger} nonce="abc" />
{/if}

<button onclick={() => (shown = !shown)}>Toggle</button>
