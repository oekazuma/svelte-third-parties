<script lang="ts">
  import StripeElement from './StripeElement.svelte';
  import type { LinkAuthenticationElementProps } from './types.js';

  let props: LinkAuthenticationElementProps = $props();
</script>

<StripeElement {...props} type="linkAuthentication" />
