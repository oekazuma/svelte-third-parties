<script lang="ts">
  import StripeElement from '../StripeElement.svelte';
  import type { TaxIdElementProps } from './types.js';

  let props: TaxIdElementProps = $props();
</script>

<StripeElement {...props} type="taxId" />
