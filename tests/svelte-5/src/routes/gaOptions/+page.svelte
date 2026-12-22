<script lang="ts">
  import { GoogleAnalytics, sendGAEvent } from 'svelte-third-parties/google';

  let dataLayerName = $state('customLayer');
</script>

<GoogleAnalytics gaId="G-TEST" {dataLayerName} debugMode nonce="abc" />

<button onclick={() => sendGAEvent('event', 'clicked')}>Send GA event</button>
<button onclick={() => (dataLayerName = 'otherLayer')}>Change layer</button>
