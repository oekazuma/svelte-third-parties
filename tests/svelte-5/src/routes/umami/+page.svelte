<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { UmamiAnalytics, umami } from 'svelte-third-parties/umami';
  import Early from './Early.svelte';

  const trigger = page.url.searchParams.has('later') ? ('interaction' as const) : undefined;
  const src = page.url.searchParams.has('own') ? 'https://stats.example.com/script.js' : undefined;

  let shown = $state(!page.url.searchParams.has('off'));
  let tag = $state('first');
  let filter = $state(!page.url.searchParams.has('plain'));
  let log = $state<string[]>([]);
</script>

{#if shown}
  <UmamiAnalytics
    websiteId="00000000-0000-0000-0000-000000000000"
    {src}
    {trigger}
    nonce="abc"
    excludeSearch
    doNotTrack={false}
    domains={['localhost', 'example.com']}
    beforeSend={filter ? (type, payload) => (payload.name === 'secret' ? null : { ...payload, tag }) : undefined}
  />
{/if}
<Early />

<button
  onclick={async () => {
    log.push('before');
    await umami.track('Signup', { plan: 'pro' });
    log.push('after');
  }}>Sign up</button
>
<button onclick={() => umami.track('secret')}>Secret</button>
<button onclick={() => umami.track((payload) => ({ ...payload, url: '/other' }))}>Page view</button>
<button onclick={() => (tag = 'second')}>Other tag</button>
<button onclick={() => (filter = !filter)}>Filter</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<a href={resolve('/')}>Top</a>

<output>{log.join(', ')}</output>
