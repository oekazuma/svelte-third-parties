<script lang="ts">
  import { GoogleAnalytics, sendGAEvent } from 'svelte-third-parties/google';
</script>

<GoogleAnalytics gaId="G-XYZ" gaScriptUrl="/lighthouse/" />

<button onclick={() => sendGAEvent('event', 'Buy', { value: 3 })}>Buy</button>
