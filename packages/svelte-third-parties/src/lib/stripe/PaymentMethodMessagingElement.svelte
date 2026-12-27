<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { PaymentMethodMessagingElementProps } from './types.js';

  let props: PaymentMethodMessagingElementProps = $props();
</script>

<StripeElement {...props} type="paymentMethodMessaging" />
