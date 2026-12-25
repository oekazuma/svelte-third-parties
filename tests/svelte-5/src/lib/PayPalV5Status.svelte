<script lang="ts">
  import { DISPATCH_ACTION, usePayPalScriptReducer } from 'svelte-third-parties/paypal/sdk-v5';

  let { gated = false }: { gated?: boolean } = $props();

  const [paypal, dispatch] = usePayPalScriptReducer();
  const state = $derived(
    ['isInitial', 'isPending', 'isResolved', 'isRejected'].filter((name) => paypal[name as 'isInitial']).join()
  );
</script>

<p id="status">{state} {paypal.loadingStatus} {paypal.options.currency} {typeof paypal.sdk?.Buttons}</p>
<p id="message">{paypal.loadingStatusErrorMessage}</p>
{#if gated && paypal.isResolved}<p id="gated">Ready</p>{/if}

<button onclick={() => dispatch({ type: DISPATCH_ACTION.LOADING_STATUS, value: 'pending' })}>Load</button>
<button onclick={() => dispatch({ type: 'resetOptions', value: { ...paypal.options, currency: 'JPY' } })}>Yen</button>
