<script lang="ts">
  import { page } from '$app/state';
  import { loadStripe, type StripeCheckoutElementsSdkOptions } from '@stripe/stripe-js';
  import {
    BillingAddressElement,
    CheckoutElementsProvider,
    ContactDetailsElement,
    CurrencySelectorElement,
    ExpressCheckoutElement,
    PaymentElement,
    ShippingAddressElement,
    TaxIdElement
  } from 'svelte-third-parties/stripe/checkout';
  import { fade } from 'svelte/transition';
  import CheckoutForm from '../../lib/CheckoutForm.svelte';

  type Options = Partial<StripeCheckoutElementsSdkOptions>;

  const stripe = loadStripe('pk_test_first');

  let log = $state<string[]>([]);
  let shown = $state(true);
  let turn = $state(0);
  let options = $state.raw<Options>(
    page.url.searchParams.has('waits') ? {} : { clientSecret: 'cs_1_secret_1', adaptivePricing: { allowed: true } }
  );

  const use = (clientSecret: Options['clientSecret']) => (options = { ...options, clientSecret });
  const style = (elementsOptions: Options['elementsOptions']) => (options = { ...options, elementsOptions });
</script>

{#if shown}
  <CheckoutElementsProvider {...{ stripe, options }} onError={(error) => log.push(`error: ${error.message}`)}>
    {#snippet children(checkoutState)}
      {#key turn}
        <div out:fade={{ duration: 300 }}>
          <PaymentElement
            id="payment"
            class="fields"
            options={{ layout: 'tabs' }}
            onReady={(element) => log.push(`ready: ${typeof element.focus}`)}
          />
        </div>
      {/key}
      {#if page.url.searchParams.has('others')}
        <BillingAddressElement options={{ display: { name: 'split' } }} />
        <ShippingAddressElement />
        <ContactDetailsElement />
        <CurrencySelectorElement />
        <TaxIdElement options={{ visibility: 'auto' }} />
        <ExpressCheckoutElement
          onReady={({ availablePaymentMethods }) => log.push(`link: ${availablePaymentMethods?.link}`)}
          onConfirm={() => {}}
        />
      {/if}
      <CheckoutForm log={(entry) => log.push(entry)} />
      <p>snippet: {checkoutState.type}</p>
    {/snippet}
  </CheckoutElementsProvider>
{/if}

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => turn++}>Next turn</button>
<button onclick={() => use('cs_2_secret_2')}>Other session</button>
<button onclick={() => use(Promise.resolve('cs_3_secret_3'))}>Session of a promise</button>
<button onclick={() => use('wrong')}>Wrong secret</button>
<button onclick={() => use('cs_paid_secret_4')}>Paid session</button>
<button onclick={() => use(Promise.reject(new Error('no session')))}>No session</button>
<button onclick={() => (options = { ...options })}>Same options</button>
<button onclick={() => style({ appearance: { theme: 'night' } })}>Night</button>
<button onclick={() => style({ appearance: { theme: 'night' }, fonts: [{ cssSrc: 'https://example.com/a.css' }] })}>
  Fonts
</button>

<output>{log.join('\n')}</output>
