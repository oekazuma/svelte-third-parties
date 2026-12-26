<script lang="ts">
  import PayPalCardField from './PayPalCardField.svelte';
  import type { CardFieldProps } from './types.js';

  let props: CardFieldProps = $props();
</script>

<PayPalCardField {...props} type="number" />
