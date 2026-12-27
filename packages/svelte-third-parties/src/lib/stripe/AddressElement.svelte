<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { AddressElementProps } from './types.js';

  let props: AddressElementProps = $props();
</script>

<StripeElement {...props} type="address" />
