<script lang="ts">
  import PaymentButton from './PaymentButton.svelte';
  import type { PayPalGuestPaymentButtonProps } from './types.js';

  let { disabled, ...options }: PayPalGuestPaymentButtonProps = $props();
</script>

<PaymentButton
  name="PayPalGuestPaymentButton"
  method="createPayPalGuestOneTimePaymentSession"
  tag="paypal-basic-card-button"
  {disabled}
  {options}
/>
