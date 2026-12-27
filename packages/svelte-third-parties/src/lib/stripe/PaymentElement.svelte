<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { PaymentElementProps } from './types.js';

  let props: PaymentElementProps = $props();
</script>

<StripeElement {...props} type="payment" />
