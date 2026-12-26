<script lang="ts">
  import { usePayPalCardFields, usePayPalCardFieldsOneTimePaymentSession } from 'svelte-third-parties/paypal';

  let { log, order }: { log: (entry: string) => void; order: () => Promise<string> } = $props();

  const card = usePayPalCardFields();
  const session = usePayPalCardFieldsOneTimePaymentSession();

  async function pay() {
    const response = await session.submit(order(), { billingAddress: { postalCode: '95131' } });
    log(response ? `${response.state} ${response.data.orderId}` : `none ${session.error?.message}`);
  }
</script>

<button onclick={pay}>Pay</button>
<p id="card">{card.error?.message ?? 'fine'}</p>
<p id="result">{session.submitResponse?.state} {session.error?.message}</p>
