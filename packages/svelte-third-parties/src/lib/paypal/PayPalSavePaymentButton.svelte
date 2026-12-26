<script lang="ts">
  import PaymentButton from './PaymentButton.svelte';
  import type { PayPalSavePaymentButtonProps } from './types.js';

  let { type = 'pay', disabled, ...options }: PayPalSavePaymentButtonProps = $props();
</script>

<PaymentButton
  name="PayPalSavePaymentButton"
  method="createPayPalSavePaymentSession"
  tag="paypal-button"
  {type}
  {disabled}
  {options}
/>
