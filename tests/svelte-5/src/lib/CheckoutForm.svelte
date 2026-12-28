<script lang="ts">
  import { useStripe } from 'svelte-third-parties/stripe';
  import { useCheckoutElements } from 'svelte-third-parties/stripe/checkout';

  let { log }: { log: (entry: string) => void } = $props();

  const stripe = useStripe();
  const checkoutState = useCheckoutElements();

  async function order() {
    if (checkoutState.type !== 'success') return;
    const [{ id, quantity }] = checkoutState.checkout.lineItems;
    await checkoutState.checkout.updateLineItemQuantity({ lineItem: id, quantity: quantity + 1 });
  }

  async function pay() {
    if (checkoutState.type !== 'success') return;
    const result = await checkoutState.checkout.confirm({ redirect: 'if_required' });
    log(result.type === 'error' ? `refused: ${result.error.message}` : `paid: ${result.session.status.type}`);
  }
</script>

<button onclick={order}>One more</button>
<button disabled={checkoutState.type !== 'success'} onclick={pay}>Pay</button>
<p>
  {#if checkoutState.type === 'success'}
    total: {checkoutState.checkout.total.total.amount}
  {:else if checkoutState.type === 'error'}
    failed: {checkoutState.error.message}
  {:else}
    {stripe.current ? 'loading the session' : 'loading'}
  {/if}
</p>
