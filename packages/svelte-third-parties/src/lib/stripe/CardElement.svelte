<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { CardElementProps } from './types.js';

  let props: CardElementProps = $props();
</script>

<StripeElement {...props} type="card" />
