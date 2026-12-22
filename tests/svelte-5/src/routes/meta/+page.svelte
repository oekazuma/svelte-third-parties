<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { MetaPixel, sendMetaEvent, updateMetaConsent } from 'svelte-third-parties/meta';

  let first = $state(true);
  let second = $state(false);
</script>

{#if first}
  <MetaPixel
    pixelId="1111111111111111"
    userData={{ em: 'a@example.com' }}
    defaultConsent={page.url.hash === '#denied' ? 'denied' : undefined}
    trigger={page.url.hash === '#later' ? 'interaction' : undefined}
    onBeforeStart={(fbq) => {
      fbq('dataProcessingOptions', []);
      if (page.url.hash === '#saved') updateMetaConsent('denied');
    }}
  />
{/if}
{#if second}<MetaPixel pixelId="2222222222222222" />{/if}

<button onclick={() => (first = !first)}>Toggle first</button>
<button onclick={() => (second = true)}>Add second</button>
<button onclick={() => sendMetaEvent('track', 'Lead', { value: 1 })}>Send event</button>
<button onclick={() => updateMetaConsent('granted')}>Accept</button>
<button onclick={() => updateMetaConsent('denied')}>Reject</button>
<a href={resolve('/')}>Top</a>
