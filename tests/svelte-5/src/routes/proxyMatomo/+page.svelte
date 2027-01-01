<script lang="ts">
  import { MatomoAnalytics, MatomoTagManager, sendEvent } from 'svelte-third-parties/matomo';
</script>

<MatomoAnalytics url="/otter" siteId="1" jsTrackerFile="script.js" phpTrackerFile="send" />
<MatomoTagManager url="/otter" containerId="aBcDeF12" />

<button onclick={() => sendEvent({ category: 'Shop', action: 'Buy', name: 'Shoes', value: 3 })}>Buy</button>
