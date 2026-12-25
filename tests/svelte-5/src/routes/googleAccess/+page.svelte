<script lang="ts">
  import { page } from '$app/state';
  import { GoogleOAuthProvider } from 'svelte-third-parties/google-oauth';
  import GoogleAccess from '../../lib/GoogleAccess.svelte';

  let log = $state<string[]>([]);
  let scope = $state('calendar');
  let name = $state('first');
  let shown = $state(true);

  function loaded() {
    if (page.url.searchParams.has('throws')) throw new Error('from the page');
  }
</script>

<GoogleOAuthProvider clientId="id" onScriptLoadSuccess={loaded} onScriptLoadError={() => log.push('failed')}>
  {#if shown}
    <GoogleAccess {scope} {name} log={(entry) => log.push(entry)} />
  {/if}
</GoogleOAuthProvider>

<button onclick={() => (name = 'second')}>Other name</button>
<button onclick={() => (scope = 'drive')}>Other scope</button>
<button onclick={() => (shown = !shown)}>Toggle</button>

<output>{log.join(' | ')}</output>
