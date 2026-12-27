<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { CardNumberElementProps } from './types.js';

  let props: CardNumberElementProps = $props();
</script>

<StripeElement {...props} type="cardNumber" />
