<script lang="ts">
  import { useEligibleMethods, type FindEligibleMethodsOptions } from 'svelte-third-parties/paypal';

  let { payload }: { payload?: FindEligibleMethodsOptions } = $props();

  const eligible = useEligibleMethods(() => ({ payload }));
</script>

<p class="eligible">
  {eligible.isLoading ? 'loading' : 'done'}
  {eligible.eligiblePaymentMethods?.isEligible('advanced_cards') ?? 'unknown'}
  {eligible.error?.message ?? ''}
</p>
