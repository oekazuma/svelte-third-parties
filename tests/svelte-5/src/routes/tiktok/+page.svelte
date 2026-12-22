<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { sendTikTokEvent, TikTokPixel, updateTikTokConsent } from 'svelte-third-parties/tiktok';

  let first = $state(true);
  let second = $state(false);
</script>

{#if first}
  <TikTokPixel
    pixelId="C0000000000000000001"
    defaultConsent={page.url.hash === '#denied' ? 'denied' : undefined}
    onBeforeStart={(ttq) => {
      ttq.identify({ email: 'a@example.com' });
      if (page.url.hash === '#saved') updateTikTokConsent('denied');
    }}
  />
{/if}
{#if second}
  <TikTokPixel pixelId="C0000000000000000002" scriptUrl="https://analytics.us.tiktok.com/i18n/pixel/events.js" />
{/if}

<button onclick={() => (first = !first)}>Toggle first</button>
<button onclick={() => (second = true)}>Add second</button>
<button onclick={() => sendTikTokEvent('track', 'Contact', { value: 1 })}>Send event</button>
<button onclick={() => updateTikTokConsent('granted')}>Accept</button>
<button onclick={() => updateTikTokConsent('denied')}>Reject</button>
<a href={resolve('/')}>Top</a>
