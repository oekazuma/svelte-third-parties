<script lang="ts">
  import { INSTANCE_LOADING_STATE, usePayPal } from 'svelte-third-parties/paypal';

  const paypal = usePayPal();
</script>

<p id="status">{paypal.isHydrated} {paypal.loadingStatus} {paypal.error?.message ?? ''}</p>
{#if paypal.loadingStatus === INSTANCE_LOADING_STATE.RESOLVED}
  <p id="instance">{typeof paypal.sdkInstance?.createPayPalOneTimePaymentSession}</p>
{/if}
