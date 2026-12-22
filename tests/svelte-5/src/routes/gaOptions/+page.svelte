<script lang="ts">
  import { GoogleAnalytics, sendGAEvent } from 'svelte-third-parties/google';
</script>

<GoogleAnalytics gaId="G-TEST" dataLayerName="customLayer" debugMode nonce="abc" />

<button onclick={() => sendGAEvent('event', 'clicked')}>Send GA event</button>
