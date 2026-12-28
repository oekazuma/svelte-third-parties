<script lang="ts">
  import StripeElement from '../StripeElement.svelte';
  import type { BillingAddressElementProps } from './types.js';

  let props: BillingAddressElementProps = $props();
</script>

<StripeElement {...props} type="billingAddress" />
