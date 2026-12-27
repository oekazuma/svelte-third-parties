<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { CardExpiryElementProps } from './types.js';

  let props: CardExpiryElementProps = $props();
</script>

<StripeElement {...props} type="cardExpiry" />
