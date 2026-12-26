<script lang="ts">
  import { usePayPalCardFields, usePayPalCardFieldsSavePaymentSession } from 'svelte-third-parties/paypal';

  let { log }: { log: (entry: string) => void } = $props();

  const card = usePayPalCardFields();
  const session = usePayPalCardFieldsSavePaymentSession();
</script>

<button
  onclick={async () => {
    const response = await session.submit('token');
    log(response ? `${response.state} ${response.data.vaultSetupToken}` : `none ${session.error?.message}`);
  }}>Save</button
>
<p id="card">{card.error?.message ?? 'fine'}</p>
