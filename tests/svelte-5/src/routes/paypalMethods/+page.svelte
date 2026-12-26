<script lang="ts">
  import { page } from '$app/state';
  import {
    PayLaterOneTimePaymentButton,
    PayPalCreditOneTimePaymentButton,
    PayPalCreditSavePaymentButton,
    PayPalGuestPaymentButton,
    PayPalOneTimePaymentButton,
    PayPalProvider,
    PayPalSavePaymentButton,
    PayPalSubscriptionButton,
    VenmoOneTimePaymentButton,
    VenmoSavePaymentButton,
    type FindEligibleMethodsOptions
  } from 'svelte-third-parties/paypal';
  import PayPalEligible from '../../lib/PayPalEligible.svelte';
  import PayPalMethodSession from '../../lib/PayPalMethodSession.svelte';

  const has = (name: string) => page.url.searchParams.has(name);
  const button = $derived(page.url.searchParams.get('button'));
  const session = $derived(page.url.searchParams.get('session'));

  let log = $state<string[]>([]);
  let shown = $state(true);
  let payload = $state.raw<FindEligibleMethodsOptions>({
    currencyCode: 'USD',
    paymentFlow: has('saving') ? 'VAULT_WITHOUT_PAYMENT' : undefined
  });

  const presentationMode = has('redirect') ? 'redirect' : undefined;
  const createOrder = async () => ({ orderId: 'order' });
  const createVaultToken = async () => ({ vaultSetupToken: 'token' });
  const createSubscription = async () => ({ subscriptionId: 'subscription' });
  const handlers = {
    onApprove: async (data: object) => {
      log.push(`approved ${JSON.stringify(data)}`);
    },
    onCancel: (data: object) => log.push(`canceled ${JSON.stringify(data)}`),
    onComplete: ({ paymentSessionState }: { paymentSessionState: string }) => log.push(paymentSessionState)
  };
</script>

{#if has('below')}<div style="height: 3000px"></div>{/if}

<PayPalProvider
  clientId="test"
  environment="sandbox"
  components={has('none')
    ? ['card-fields']
    : ['paypal-payments', 'paypal-guest-payments', 'paypal-subscriptions', 'venmo-payments']}
  eligibleMethodsResponse={has('hydrated')
    ? { eligible_methods: { paylater: { country_code: 'DE', product_code: 'PAYLATER' } } }
    : undefined}
>
  {#if has('eligible')}<PayPalEligible {payload} />{/if}
  {#if shown}
    {#if button === 'PayLaterOneTimePaymentButton'}
      <PayLaterOneTimePaymentButton {createOrder} {...handlers} />
    {:else if button === 'PayPalCreditOneTimePaymentButton'}
      <PayPalCreditOneTimePaymentButton {createOrder} {...handlers} />
    {:else if button === 'PayPalCreditSavePaymentButton'}
      <PayPalCreditSavePaymentButton {createVaultToken} {...handlers} />
    {:else if button === 'PayPalGuestPaymentButton'}
      <PayPalGuestPaymentButton {createOrder} {...handlers} />
    {:else if button === 'PayPalSavePaymentButton'}
      <PayPalSavePaymentButton {createVaultToken} {...handlers} />
    {:else if button === 'PayPalSubscriptionButton'}
      <PayPalSubscriptionButton {createSubscription} {...handlers} />
    {:else if button === 'VenmoOneTimePaymentButton'}
      <VenmoOneTimePaymentButton {createOrder} sandboxSupport={{ enabled: true }} {...handlers} />
    {:else if button === 'VenmoSavePaymentButton'}
      <VenmoSavePaymentButton {createVaultToken} {...handlers} />
    {:else if session}
      <PayPalMethodSession name={session} {handlers} />
    {:else}
      <PayPalOneTimePaymentButton {createOrder} {presentationMode} {...handlers} />
      <PayPalSavePaymentButton {createVaultToken} {presentationMode} {...handlers} />
    {/if}
  {/if}
  <p id="after">After the button</p>
</PayPalProvider>

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => (payload = { ...payload, amount: '20.00' })}>Other amount</button>
<button onclick={() => (payload = { currencyCode: 'JPY' })}>Yen</button>

<output>{log.join(' | ')}</output>
