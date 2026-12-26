<script lang="ts">
  import PaymentButton from './PaymentButton.svelte';
  import type { VenmoOneTimePaymentButtonProps } from './types.js';

  let { type = 'pay', disabled, ...options }: VenmoOneTimePaymentButtonProps = $props();
</script>

<PaymentButton
  name="VenmoOneTimePaymentButton"
  method="createVenmoOneTimePaymentSession"
  tag="venmo-button"
  {type}
  {disabled}
  {options}
/>
