<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { IbanElementProps } from './types.js';

  let props: IbanElementProps = $props();
</script>

<StripeElement {...props} type="iban" />
