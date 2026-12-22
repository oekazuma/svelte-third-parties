<script lang="ts">
  import { resolve } from '$app/paths';
  import { GoogleAnalytics, GoogleTagManager } from 'svelte-third-parties/google';

  let { children } = $props();
</script>

<GoogleTagManager gtmId="GTM-XYZ" />
<GoogleAnalytics gaId="G-XYZ" />

<nav>
  <a href={resolve('/')}>Events</a>
  <a href={resolve('/embeds')}>Embeds</a>
</nav>

{@render children()}
