<script lang="ts">
  import PaymentButton from './PaymentButton.svelte';
  import type { PayPalCreditOneTimePaymentButtonProps } from './types.js';

  let { disabled, ...options }: PayPalCreditOneTimePaymentButtonProps = $props();
</script>

<PaymentButton
  name="PayPalCreditOneTimePaymentButton"
  method="createPayPalCreditOneTimePaymentSession"
  tag="paypal-credit-button"
  source="credit"
  {disabled}
  {options}
/>
