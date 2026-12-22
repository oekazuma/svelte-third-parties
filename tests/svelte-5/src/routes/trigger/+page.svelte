<script lang="ts">
  import { GoogleAnalytics, GoogleTagManager, sendGAEvent } from 'svelte-third-parties/google';

  let shown = $state(true);
</script>

{#if shown}
  <GoogleAnalytics
    gaId="G-TEST"
    gaScriptUrl="/metrics/gtag.js"
    defaultConsent={{ ad_storage: 'denied' }}
    onBeforeStart={(gtag) => gtag('set', 'url_passthrough', true)}
    trigger="interaction"
  />
{/if}
<GoogleTagManager gtmId="GTM-TEST" dataLayerName="gtmLayer" trigger="idle" />

<img src="https://example.com/slow.png" alt="" />

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => sendGAEvent('event', 'early')}>Send event</button>
