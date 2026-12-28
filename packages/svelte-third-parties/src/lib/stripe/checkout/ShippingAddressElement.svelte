<script lang="ts">
  import StripeElement from '../StripeElement.svelte';
  import type { ShippingAddressElementProps } from './types.js';

  let props: ShippingAddressElementProps = $props();
</script>

<StripeElement {...props} type="shippingAddress" />
