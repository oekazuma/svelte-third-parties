<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { Adsense } from 'svelte-third-parties/google-adsense';
  import Script from 'svelte-third-parties/script';

  const client = 'ca-pub-0000000000000000';
  const trigger = $derived(page.url.searchParams.has('later') ? ('interaction' as const) : undefined);

  let log = $state<string[]>([]);
  let props = $state.raw({ adSlot: '1', class: 'mine', style: 'min-height: 100px' });
  let wide = $state(false);
  let another = $state(false);
  let words = $state(true);
  let key = $state(0);
</script>

{#if page.url.searchParams.has('auto')}
  <Script
    src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={client}"
    crossorigin="anonymous"
    onLoad={() => log.push('auto')}
  />
{/if}

{#key key}
  <Adsense
    {client}
    {...props}
    {trigger}
    responsive="true"
    adTest="on"
    data-testid="first"
    onError={(error) => log.push(error.message)}
  />
{/key}

<div style:display={wide ? 'block' : 'none'}>
  <Adsense {client} adSlot="2" {trigger} data-testid="hidden" onError={(error) => log.push(error.message)}>
    {#snippet fallback()}{/snippet}
  </Adsense>
</div>

<Adsense
  {client}
  adSlot="unfilled"
  {trigger}
  layout="in-article"
  format="fluid"
  data-testid="replaced"
  fallback={words ? own : undefined}
/>
{#snippet own()}<p>Our own words</p>{/snippet}

<Adsense
  {client}
  adSlot="unfilled"
  {trigger}
  format=""
  layoutKey="-fb+5w"
  style="display: inline-block; width: 300px; height: 250px"
  data-testid="kept"
/>

{#if another}
  <Adsense {client} adSlot="3" data-testid="another" onError={(error) => log.push(error.message)} />
{/if}

<button onclick={() => (wide = true)}>Show</button>
<button onclick={() => (props = { ...props, class: 'yours' })}>Same ad</button>
<button onclick={() => (props = { ...props, adSlot: '4' })}>Other slot</button>
<button onclick={() => key++}>New ad</button>
<button onclick={() => (another = true)}>Another</button>
<button onclick={() => (words = false)}>No fallback</button>
<a href={resolve('/')}>Top</a>

<output>{log.join(', ')}</output>
