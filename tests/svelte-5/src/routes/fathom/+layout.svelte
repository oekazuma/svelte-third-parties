<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import * as Fathom from 'svelte-third-parties/fathom';
  import Early from './Early.svelte';

  let { children } = $props();

  const has = (name: string) => page.url.searchParams.has(name);
  const trigger = has('later') ? ('interaction' as const) : undefined;
  const once = has('once');
  const manual = once || has('manual');
  const options = has('options')
    ? {
        url: 'https://stats.example.com/script.js',
        honorDNT: true,
        canonical: false,
        includedDomains: ['localhost', 'example.com'],
        excludedDomains: ['preview.example.com'],
        spa: 'history' as const
      }
    : {};

  let shown = $state(!has('off') && !has('load'));
  let enabled = $state('');

  // As in an app that comes from `fathom-client`. This also runs on the server.
  if (page.url.searchParams.has('load')) Fathom.load('MADEUP', { spa: 'hash' });

  afterNavigate(({ type }) => {
    if (type === 'enter' ? manual : !once) Fathom.trackPageview();
  });
</script>

{#if shown}
  <Fathom.FathomAnalytics siteId="MADEUP" {...options} auto={manual ? false : undefined} {trigger} nonce="abc" />
{/if}
{#if !manual}<Early />{/if}

<button
  onclick={() => {
    Fathom.trackEvent('Sign up', { _value: 100 });
    Fathom.trackGoal('GOAL', 5);
  }}>Sign up</button
>
<button onclick={() => Fathom.trackPageview({ url: 'https://example.com/other' })}>Page view</button>
<button onclick={() => Fathom.setSite('OTHER')}>Other site</button>
<button onclick={() => Fathom.blockTrackingForMe()}>Block</button>
<button onclick={() => Fathom.enableTrackingForMe()}>Enable</button>
<button onclick={() => (enabled = String(Fathom.isTrackingEnabled()))}>Enabled?</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<a href={resolve('/fathom/next')}>Next</a>
<a href={resolve('/fathom')}>First</a>

<output>{enabled}</output>
{@render children()}
