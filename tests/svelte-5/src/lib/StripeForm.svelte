<script lang="ts">
  import { CardElement, useElements, useStripe } from 'svelte-third-parties/stripe';

  let { log }: { log: (entry: string) => void } = $props();

  const stripe = useStripe();
  const elements = useElements();

  async function pay() {
    if (!stripe.current || !elements.current) return;
    const { error } = await elements.current.submit();
    if (error) {
      log(`refused: ${error.message}`);
      return;
    }
    const result = await stripe.current.confirmPayment({
      elements: elements.current,
      clientSecret: 'pi_1_secret_1',
      confirmParams: { return_url: 'https://example.com/thanks' }
    });
    log(result.error ? `failed: ${result.error.message}` : 'paid');
  }

  function findCard() {
    const card = elements.current?.getElement(CardElement);
    log(card === elements.current?.getElement('card') && card ? 'same card' : 'no card');
  }
</script>

<button disabled={!stripe.current} onclick={pay}>Pay</button>
<button onclick={findCard}>Find card</button>
