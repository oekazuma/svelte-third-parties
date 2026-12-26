<script lang="ts">
  import PaymentButton from './PaymentButton.svelte';
  import type { PayLaterOneTimePaymentButtonProps } from './types.js';

  let { disabled, ...options }: PayLaterOneTimePaymentButtonProps = $props();
</script>

<PaymentButton
  name="PayLaterOneTimePaymentButton"
  method="createPayLaterOneTimePaymentSession"
  tag="paypal-pay-later-button"
  source="paylater"
  {disabled}
  {options}
/>
