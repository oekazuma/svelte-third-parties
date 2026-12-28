<script lang="ts">
  import StripeElement from '../StripeElement.svelte';
  import type { CurrencySelectorElementProps } from './types.js';

  let props: CurrencySelectorElementProps = $props();
</script>

<StripeElement {...props} type="currencySelector" />
