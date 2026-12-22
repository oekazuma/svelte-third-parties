<script lang="ts">
  import { GoogleTagManager, sendGTMEvent, updateConsent } from 'svelte-third-parties/google';

  let shown = $state(false);
</script>

{#if shown}
  <GoogleTagManager
    gtmId="GTM-TEST"
    dataLayerName="customLayer"
    dataLayer={{ user_id: 'example-user' }}
    defaultConsent={{ ad_storage: 'denied', analytics_storage: 'denied' }}
  />
{/if}

<button onclick={() => sendGTMEvent({ event: 'early' }, 'customLayer')}>Send event</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => updateConsent({ analytics_storage: 'granted' })}>Accept analytics</button>
<button onclick={() => updateConsent({ ad_storage: 'granted' })}>Accept ads</button>
