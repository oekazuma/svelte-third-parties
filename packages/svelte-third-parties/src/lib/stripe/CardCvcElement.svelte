<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { CardCvcElementProps } from './types.js';

  let props: CardCvcElementProps = $props();
</script>

<StripeElement {...props} type="cardCvc" />
