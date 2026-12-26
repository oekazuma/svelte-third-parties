<script lang="ts">
  import PaymentButton from './PaymentButton.svelte';
  import type { PayPalOneTimePaymentButtonProps } from './types.js';

  let { type = 'pay', disabled, ...options }: PayPalOneTimePaymentButtonProps = $props();
</script>

<PaymentButton
  name="PayPalOneTimePaymentButton"
  method="createPayPalOneTimePaymentSession"
  tag="paypal-button"
  {type}
  {disabled}
  {options}
/>
