<script lang="ts">
  import { GoogleTagManager, sendGTMEvent, updateConsent } from 'svelte-third-parties/google';

  let shown = $state(false);
  let attempts = 0;

  function onBeforeStart() {
    attempts += 1;
    if (attempts === 1) throw new Error('first attempt');
    updateConsent({ ad_storage: 'granted' });
  }
</script>

<svelte:boundary>
  {#if shown}
    <GoogleTagManager gtmId="GTM-TEST" defaultConsent={{ ad_storage: 'denied' }} {onBeforeStart} />
  {/if}

  {#snippet failed(error, reset)}
    <p>{String(error)}</p>
    <button onclick={reset}>Retry</button>
  {/snippet}
</svelte:boundary>

<button onclick={() => sendGTMEvent({ event: 'early' })}>Send event</button>
<button onclick={() => (shown = true)}>Start</button>
