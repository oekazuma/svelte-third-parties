<script lang="ts">
  import PaymentButton from './PaymentButton.svelte';
  import type { PayPalCreditSavePaymentButtonProps } from './types.js';

  let { disabled, ...options }: PayPalCreditSavePaymentButtonProps = $props();
</script>

<PaymentButton
  name="PayPalCreditSavePaymentButton"
  method="createPayPalCreditSavePaymentSession"
  tag="paypal-credit-button"
  source="credit"
  {disabled}
  {options}
/>
