<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { ContactDetailsElementProps } from './types.js';

  let props: ContactDetailsElementProps = $props();
</script>

<StripeElement {...props} type="contactDetails" />
