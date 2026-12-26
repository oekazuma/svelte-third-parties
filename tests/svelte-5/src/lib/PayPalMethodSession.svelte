<script lang="ts">
  import {
    usePayLaterOneTimePaymentSession,
    usePayPal,
    usePayPalCreditOneTimePaymentSession,
    usePayPalCreditSavePaymentSession,
    usePayPalGuestPaymentSession,
    usePayPalSavePaymentSession,
    usePayPalSubscriptionPaymentSession,
    useVenmoOneTimePaymentSession,
    useVenmoSavePaymentSession,
    type BasePaymentSessionReturn
  } from 'svelte-third-parties/paypal';

  interface Props {
    name: string;
    handlers: { onApprove(data: object): Promise<void>; onCancel(data: object): void };
  }

  let { name, handlers }: Props = $props();

  const paypal = usePayPal();
  const guest = usePayPalGuestPaymentSession(() => ({ createOrder: async () => ({ orderId: 'order' }), ...handlers }));
  const sessions: Record<string, BasePaymentSessionReturn> = {
    usePayPalGuestPaymentSession: guest,
    usePayLaterOneTimePaymentSession: usePayLaterOneTimePaymentSession(() => ({ orderId: 'order', ...handlers })),
    usePayPalCreditOneTimePaymentSession: usePayPalCreditOneTimePaymentSession(() => ({
      orderId: 'order',
      ...handlers
    })),
    usePayPalCreditSavePaymentSession: usePayPalCreditSavePaymentSession(() => ({
      vaultSetupToken: 'token',
      ...handlers
    })),
    usePayPalSavePaymentSession: usePayPalSavePaymentSession(() => ({ vaultSetupToken: 'token', ...handlers })),
    usePayPalSubscriptionPaymentSession: usePayPalSubscriptionPaymentSession(() => ({
      createSubscription: async () => ({ subscriptionId: 'subscription' }),
      ...handlers
    })),
    useVenmoOneTimePaymentSession: useVenmoOneTimePaymentSession(() => ({ orderId: 'order', ...handlers })),
    useVenmoSavePaymentSession: useVenmoSavePaymentSession(() => ({ vaultSetupToken: 'token', ...handlers }))
  };
  const session = $derived(sessions[name]);
</script>

<paypal-basic-card-container>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <paypal-basic-card-button bind:this={guest.buttonRef.current} onclick={guest.handleClick}></paypal-basic-card-button>
</paypal-basic-card-container>
<button onclick={session.handleClick} disabled={session.isPending || session.error !== null}>Start</button>
<button onclick={session.handleCancel}>Cancel</button>
<button onclick={session.handleDestroy}>Destroy</button>
<p id="country">{paypal.eligiblePaymentMethods?.getDetails('paylater').countryCode ?? 'none'}</p>
