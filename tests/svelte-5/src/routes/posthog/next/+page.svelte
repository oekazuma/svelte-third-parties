<script lang="ts">
  import { PostHogFeature } from 'svelte-third-parties/posthog';

  let flag = $state('color');
</script>

<svelte:head><title>Next page</title></svelte:head>

<h1>Next</h1>
<PostHogFeature {flag}><p>Feature {flag}</p></PostHogFeature>
<button onclick={() => (flag = flag === 'color' ? 'beta' : 'color')}>Swap</button>
