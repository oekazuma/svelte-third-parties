<script lang="ts">
  import { usePayPalOneTimePaymentSession, type PayPalPresentationModeOptions } from 'svelte-third-parties/paypal';

  let { log, mode }: { log: (entry: string) => void; mode: PayPalPresentationModeOptions } = $props();

  const session = usePayPalOneTimePaymentSession(() => ({
    ...mode,
    orderId: 'own',
    onApprove: async ({ orderId, payerId }) => log(`approved ${orderId} ${payerId}`),
    onCancel: ({ orderId }) => log(`canceled ${orderId}`),
    onError: (error) => log(`error ${error.message}`)
  }));

  // An object, as in React
  const other = usePayPalOneTimePaymentSession({
    createOrder: async () => ({ orderId: 'other' }),
    onApprove: async ({ orderId }) => log(`approved ${orderId}`)
  });
</script>

<button onclick={async () => log(`result ${JSON.stringify(await session.handleClick())}`)}>Pay</button>
<button onclick={other.handleClick}>Pay other</button>
<button onclick={session.handleCancel}>Cancel</button>
<button onclick={session.handleDestroy}>Destroy</button>
<p id="session">{session.isPending} {session.error?.message ?? ''}</p>
