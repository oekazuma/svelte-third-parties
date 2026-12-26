<script lang="ts">
  import { page } from '$app/state';
  import {
    PayPalCardCvvField,
    PayPalCardExpiryField,
    PayPalCardFieldsProvider,
    PayPalCardNameField,
    PayPalCardNumberField,
    PayPalProvider,
    type CardFieldProps,
    type FindEligibleMethodsOptions,
    type PayPalCardFieldsProviderProps,
    type PayPalProviderProps
  } from 'svelte-third-parties/paypal';
  import PayPalCardForm from '../../lib/PayPalCardForm.svelte';
  import PayPalCardSave from '../../lib/PayPalCardSave.svelte';
  import PayPalEligible from '../../lib/PayPalEligible.svelte';

  const has = (name: string) => page.url.searchParams.has(name);

  let log = $state<string[]>([]);
  let shown = $state(true);
  let formShown = $state(true);
  let nameShown = $state(!has('noName'));
  let numberShown = $state(!has('noNumber'));
  let second = $state(false);
  let locale = $state<string>();
  let shop = $state('first');
  let number = $state.raw<CardFieldProps>({ placeholder: 'Number', style: { input: { color: 'red' } } });
  let payload = $state.raw<FindEligibleMethodsOptions | undefined>(
    has('hydrated') || has('noPayload') ? undefined : { currencyCode: 'USD' }
  );
  let card = $state.raw<PayPalCardFieldsProviderProps>({
    amount: { value: '10.00', currencyCode: 'USD' },
    change: ({ sender }) => log.push(`first ${sender}`)
  });
  let answer: (value: string | Error) => void = () => {};

  const credential = $derived<Pick<PayPalProviderProps, 'clientId'> | Pick<PayPalProviderProps, 'clientToken'>>(
    has('token') ? { clientToken: 'token' } : { clientId: shop }
  );

  function order() {
    if (has('noOrder')) return Promise.reject<string>(new Error('no order'));
    if (!has('slow')) return Promise.resolve('order');
    return new Promise<string>((resolve, reject) => {
      answer = (value) => (typeof value === 'string' ? resolve(value) : reject(value));
    });
  }
</script>

{#if has('below')}<div style="height: 3000px"></div>{/if}

{#if shown}
  <PayPalProvider
    {...credential as { clientId: string }}
    environment="sandbox"
    nonce="abc"
    {locale}
    components={has('buttons') ? undefined : ['card-fields']}
    eligibleMethodsResponse={has('hydrated')
      ? { eligible_methods: { advanced_cards: { can_be_vaulted: true } } }
      : undefined}
  >
    {#if has('eligible')}
      <PayPalEligible {payload} />
      {#if second}<PayPalEligible {payload} />{/if}
    {:else}
      <PayPalCardFieldsProvider {...card}>
        {#if formShown}
          {#if nameShown}<PayPalCardNameField placeholder="Name" />{/if}
          {#if numberShown}<PayPalCardNumberField {...number} />{/if}
          {#if has('twice')}<PayPalCardNumberField placeholder="Twice" />{/if}
          <PayPalCardExpiryField containerClassName="expiry" />
          <PayPalCardCvvField containerStyles="height: 60px" />
        {/if}
        {#if has('token')}
          <PayPalCardSave log={(entry) => log.push(entry)} />
        {:else}
          <PayPalCardForm {order} log={(entry) => log.push(entry)} />
        {/if}
      </PayPalCardFieldsProvider>
    {/if}
    <p id="after">After the fields</p>
  </PayPalProvider>
{/if}

{#if has('shops')}
  <PayPalProvider clientId="second" environment="sandbox" components={['card-fields']}>
    <PayPalEligible />
  </PayPalProvider>
{/if}

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => (formShown = !formShown)}>Toggle form</button>
<button onclick={() => (nameShown = !nameShown)}>Toggle name</button>
<button onclick={() => (numberShown = !numberShown)}>Toggle number</button>
<button onclick={() => answer('late')}>Answer</button>
<button onclick={() => (number = { placeholder: 'Number', style: { input: { color: 'red' } } })}>Same number</button>
<button onclick={() => (number = { ...number, placeholder: '番号' })}>Other number</button>
<button onclick={() => (locale = 'ja-JP')}>Japanese</button>
<button
  onclick={() =>
    (card = {
      amount: { value: '20.00', currencyCode: 'USD' },
      change: ({ sender }) => log.push(`second ${sender}`)
    })}>Other cart</button
>
<button onclick={() => (card = {})}>No amount</button>
<button onclick={() => (card = { amount: { value: '', currencyCode: 'USD' } })}>Empty amount</button>
<button onclick={() => (shop = 'second')}>Other shop</button>
<button onclick={() => (second = true)}>Second</button>
<button onclick={() => (payload = { currencyCode: 'USD' })}>Same payload</button>
<button onclick={() => (payload = { currencyCode: 'XXX' })}>Other payload</button>

<output>{log.join(' | ')}</output>
