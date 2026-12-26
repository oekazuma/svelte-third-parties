<script lang="ts">
  import PaymentButton from './PaymentButton.svelte';
  import type { VenmoSavePaymentButtonProps } from './types.js';

  let { type = 'pay', disabled, ...options }: VenmoSavePaymentButtonProps = $props();
</script>

<PaymentButton
  name="VenmoSavePaymentButton"
  method="createVenmoSavePaymentSession"
  tag="venmo-button"
  {type}
  {disabled}
  {options}
/>
