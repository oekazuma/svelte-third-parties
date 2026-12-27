<script lang="ts">
  import { page } from '$app/state';
  import { loadStripe, type StripeElementsOptions, type StripePaymentElementOptions } from '@stripe/stripe-js';
  import {
    AddressElement,
    CardCvcElement,
    CardElement,
    CardExpiryElement,
    CardNumberElement,
    ContactDetailsElement,
    Elements,
    ExpressCheckoutElement,
    IbanElement,
    LinkAuthenticationElement,
    PaymentElement,
    PaymentMethodMessagingElement
  } from 'svelte-third-parties/stripe';
  import { fade } from 'svelte/transition';
  import StripeForm from '../../lib/StripeForm.svelte';

  const has = (name: string) => page.url.searchParams.has(name);

  let log = $state<string[]>([]);
  let shown = $state(!has('hidden'));
  let turn = $state(0);
  let split = $state(false);
  let handler = $state('first');
  let listens = $state(false);
  let stripe = $state.raw(loadStripe('pk_test_first'));
  let options = $state<StripeElementsOptions>({ mode: 'payment', amount: 1000, currency: 'usd' });
  let payment = $state.raw<StripePaymentElementOptions>({ layout: 'tabs', readOnly: false });
  let address = $state.raw({} as { mode: 'shipping' });
</script>

{#if shown}
  <Elements
    {...{ stripe, options }}
    onError={has('silent') ? undefined : (error) => log.push(`error: ${error.message}`)}
  >
    {#snippet children({ stripe, elements })}
      {#if has('cards')}
        {#if split}
          <CardNumberElement />
          <CardExpiryElement />
          <CardCvcElement />
        {:else}
          <div out:fade={{ duration: 300 }}>
            <CardElement class="card" options={{ hidePostalCode: true }} onReady={(card) => card.focus()} />
          </div>
        {/if}
      {:else if has('others')}
        <ExpressCheckoutElement
          onReady={({ availablePaymentMethods }) => log.push(`link: ${availablePaymentMethods?.link}`)}
          onConfirm={() => {}}
        />
        <AddressElement options={address} />
        {#if split}<ContactDetailsElement />{:else}<LinkAuthenticationElement />{/if}
        <IbanElement options={{ supportedCountries: ['SEPA'] }} />
        <PaymentMethodMessagingElement options={{ amount: 1000, currency: 'USD', paymentMethodTypes: ['klarna'] }} />
      {:else}
        {#key turn}
          <div out:fade={{ duration: 300 }}>
            <PaymentElement
              id="payment"
              class="fields"
              options={payment}
              onReady={(element) => log.push(`ready: ${element === elements?.getElement('payment')}`)}
              onChange={({ complete }) => log.push(`${handler}: ${complete}`)}
              onFocus={listens ? () => log.push('focus') : undefined}
            />
          </div>
        {/key}
      {/if}
      <StripeForm log={(entry) => log.push(entry)} />
      <p>{stripe && elements ? 'loaded' : 'loading'}</p>
    {/snippet}
  </Elements>
{/if}

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => turn++}>Next turn</button>
<button onclick={() => (split = true)}>Split</button>
<button onclick={() => (handler = 'second')}>Other handler</button>
<button onclick={() => (listens = !listens)}>Listen</button>
<button onclick={() => (stripe = loadStripe('pk_test_second'))}>Other shop</button>
<button onclick={() => Object.assign(options, { amount: 2000 })}>Double</button>
<button onclick={() => (options = { ...options })}>Same options</button>
<button onclick={() => Object.assign(options, { amount: '12', currency: 'eur' })}>Wrong amount</button>
<button onclick={() => (options = { clientSecret: 'pi_1_secret_1' })}>With secret</button>
<button onclick={() => (options = { clientSecret: 'wrong' })}>Wrong secret</button>
<button onclick={() => (payment = { ...payment, layout: 'accordion' })}>Accordion</button>
<button onclick={() => (address = { mode: 'shipping' })}>Shipping</button>

<output>{log.join('\n')}</output>
