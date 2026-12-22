<script lang="ts">
  import { GoogleAnalytics } from 'svelte-third-parties/google';

  let { children } = $props();
</script>

<!-- after the page on purpose: events sent in the page's onMount must still follow `config` -->
{@render children()}

<GoogleAnalytics gaId="G-TEST" />
<!-- a second instance with the same ID must not load the tag again -->
<GoogleAnalytics gaId="G-TEST" />
