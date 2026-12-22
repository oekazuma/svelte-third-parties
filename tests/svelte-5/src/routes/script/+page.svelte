<script lang="ts">
  import { MetaPixel } from 'svelte-third-parties/meta';
  import Script from 'svelte-third-parties/script';

  let log = $state<string[]>([]);
  let src = $state('https://example.com/widget.js');
  let shown = $state(true);
  let twice = $state(false);
  let lazy = $state(false);
  let pixel = $state(false);
  let pixelScript = $state(false);
  let box = $state<HTMLElement>();

  const handlers = (name: string) => ({
    onLoad: (event: Event) => log.push(`${name} ${event.type}`),
    onReady: () => log.push(`${name} ready ${box?.tagName}`),
    onError: (event: Event) => log.push(`${name} ${event.type}`)
  });
</script>

<svelte:head>
  <script async src="https://example.com/head.js"></script>
</svelte:head>

{#if shown}
  <Script
    {src}
    id="widget"
    async={false}
    nonce="abc"
    crossorigin="anonymous"
    data-key="1"
    data-on={true}
    data-off={false}
    data-empty={undefined}
    {...handlers('widget')}
  />
  <div bind:this={box}></div>
{/if}
{#if twice}
  <Script {src} {...handlers('second')} />
{/if}
{#if lazy}
  <Script src="https://example.com/lazy.js" trigger="interaction" {...handlers('lazy')} />
{/if}
{#if pixel}
  <MetaPixel pixelId="1" />
{/if}
{#if pixelScript}
  <Script src="https://connect.facebook.net/en_US/fbevents.js" {...handlers('pixel')} />
{/if}
<Script src="https://example.com/next.js" strategy="lazyOnload" {...handlers('next')} />
<Script src="https://example.com/head.js" {...handlers('head')} />

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => (twice = !twice)}>Second</button>
<button onclick={() => (lazy = !lazy)}>Lazy</button>
<button onclick={() => (pixel = !pixel)}>Pixel</button>
<button onclick={() => (pixelScript = !pixelScript)}>Script of the pixel</button>
<button onclick={() => (src = 'https://example.com/other.js')}>Change src</button>
<output>{log.join(', ')}</output>
