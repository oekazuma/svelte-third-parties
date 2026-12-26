<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import {
    PayPalOneTimePaymentButton,
    PayPalProvider,
    type PayPalOneTimePaymentButtonProps,
    type PayPalProviderProps
  } from 'svelte-third-parties/paypal';
  import PayPalStatus from '../../lib/PayPalStatus.svelte';

  const has = (name: string) => page.url.searchParams.has(name);

  let log = $state<string[]>([]);
  let shown = $state(true);
  let disabled = $state(false);
  let cart = $state('first');
  let settings = $state.raw<PayPalProviderProps>({ clientId: 'test', environment: 'sandbox', nonce: 'abc' });
  let options = $state.raw(forCart('first'));
  let answer = () => {};

  function forCart(name: string): PayPalOneTimePaymentButtonProps {
    return {
      presentationMode: has('popup') ? 'popup' : undefined,
      createOrder: async () => {
        if (has('slow')) await new Promise<void>((resolve) => (answer = resolve));
        if (has('noOrder')) throw new Error('no order');
        return { orderId: name };
      },
      onApprove: async ({ orderId, payerId }) => {
        log.push(`${name} approved ${orderId} ${payerId}`);
      },
      onCancel: ({ orderId }) => log.push(`${name} canceled ${orderId}`),
      onComplete: ({ paymentSessionState }) => log.push(`${name} ${paymentSessionState}`),
      ...(!has('noHandler') && { onError: (error) => log.push(`${name} error ${error.message}`) })
    };
  }

  onMount(() => {
    if (has('later')) settings = { clientId: undefined, environment: 'sandbox' };
    if (has('promise')) settings = { clientToken: Promise.resolve('token'), environment: 'production' };
    if (has('rejected')) settings = { clientId: Promise.reject(new Error('offline')), environment: 'sandbox' };
  });
</script>

{#if has('below')}<div style="height: 3000px"></div>{/if}
{#if has('slowPage')}<img src="/slow.png" alt="" />{/if}

{#if shown}
  <PayPalProvider {...settings}>
    <PayPalOneTimePaymentButton {...options} {disabled} />
    <p id="after">After the button</p>
    {#if has('status')}<PayPalStatus />{/if}
  </PayPalProvider>
{/if}

{#if has('live')}
  <PayPalProvider clientId="live" environment="production"><PayPalStatus /></PayPalProvider>
{/if}

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => answer()}>Answer</button>
<button onclick={() => (disabled = !disabled)}>Disable</button>
<button onclick={() => (options = forCart(cart))}>Same options</button>
<button onclick={() => (options = forCart((cart = 'second')))}>Other cart</button>
<button onclick={() => (options = { ...options, presentationMode: 'redirect' })}>Redirect</button>
<button onclick={() => (settings = { clientId: 'test', environment: 'sandbox', nonce: 'abc' })}>Same settings</button>
<button onclick={() => (settings = { clientId: 'test', environment: 'sandbox', nonce: 'abc', locale: 'ja-JP' })}>
  Japanese
</button>

<output>{log.join(' | ')}</output>
