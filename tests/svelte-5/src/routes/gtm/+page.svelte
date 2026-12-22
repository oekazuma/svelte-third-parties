<script lang="ts">
  import { GoogleTagManager, sendGTMEvent } from 'svelte-third-parties/google';
</script>

<GoogleTagManager
  gtmId="GTM-TEST"
  gtmScriptUrl="/metrics/"
  dataLayerName="customLayer"
  dataLayer={{ user_id: 'example-user' }}
  auth="AUTH"
  preview="env-1"
  nonce="abc"
/>

<button onclick={() => sendGTMEvent({ event: 'clicked' })}>Send GTM event</button>
