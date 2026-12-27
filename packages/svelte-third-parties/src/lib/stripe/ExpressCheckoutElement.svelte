<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { ExpressCheckoutElementProps } from './types.js';

  let props: ExpressCheckoutElementProps = $props();
</script>

<StripeElement {...props} type="expressCheckout" />
