<script lang="ts">
  import PaymentButton from './PaymentButton.svelte';
  import type { PayPalSubscriptionButtonProps } from './types.js';

  let { type = 'subscribe', disabled, ...options }: PayPalSubscriptionButtonProps = $props();
</script>

<PaymentButton
  name="PayPalSubscriptionButton"
  method="createPayPalSubscriptionPaymentSession"
  tag="paypal-button"
  {type}
  {disabled}
  {options}
/>
