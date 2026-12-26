<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import {
    FUNDING,
    PayPalButtons,
    PayPalScriptProvider,
    type PayPalButtonsComponentProps,
    type PayPalScriptOptions
  } from 'svelte-third-parties/paypal/sdk-v5';
  import PayPalV5Status from '../../lib/PayPalV5Status.svelte';

  const has = (name: string) => page.url.searchParams.has(name);
  const dollars: PayPalScriptOptions = {
    clientId: 'test',
    currency: 'USD',
    components: ['buttons', 'marks'],
    dataCspNonce: 'abc',
    environment: 'sandbox',
    ...(has('pinned') && { dataNamespace: 'mine' })
  };

  let log = $state<string[]>([]);
  let shown = $state(true);
  let buttonsShown = $state(true);
  let disabled = $state(has('disabled'));
  let deferLoading = $state(has('defer'));
  let total = $state(10);
  let settings = $state.raw<PayPalScriptOptions>(has('later') ? { ...dollars, clientId: undefined } : dollars);
  let buttons = $state.raw(forCart('first'));
  let answer = () => {};
  let enable = () => {};

  function forCart(name: string): PayPalButtonsComponentProps {
    return {
      style: { layout: 'vertical', height: has('badStyle') ? 10 : 40 },
      createOrder: async ({ paymentSource }) => {
        log.push(`${name} order ${paymentSource}`);
        if (has('slow')) await new Promise<void>((resolve) => (answer = resolve));
        if (has('noOrder')) throw new Error('no order');
        return name;
      },
      onApprove: async ({ orderID, payerID }) => {
        log.push(`${name} approved ${orderID} ${payerID}`);
      },
      onCancel: ({ orderID }) => log.push(`${name} canceled ${orderID}`),
      ...(has('invalid') && { onClick: (_, actions) => actions.reject() }),
      ...(has('form') && {
        onInit: (_, actions) => {
          void actions.disable();
          enable = actions.enable;
        }
      }),
      ...(!has('noHandler') && { onError: (error) => log.push(`${name} error ${error.message}`) })
    };
  }

  onMount(() => {
    if (has('later')) settings = dollars;
  });
</script>

{#if has('below')}<div style="height: 3000px"></div>{/if}

{#if shown}
  <PayPalScriptProvider options={settings} {deferLoading}>
    {#if buttonsShown && !has('noButtons')}
      <PayPalButtons
        {...buttons}
        class="box"
        {disabled}
        message={{ amount: total }}
        forceReRender={[has('force') ? BigInt(total) : 0]}
        fundingSource={has('venmo') ? FUNDING.VENMO : undefined}
      >
        <p id="instead">Not available</p>
      </PayPalButtons>
    {/if}
    {#if has('status')}<PayPalV5Status gated={has('noButtons')} />{/if}
  </PayPalScriptProvider>
{/if}

{#if has('second')}
  <PayPalScriptProvider options={{ clientId: 'test', currency: 'EUR' }}>
    <PayPalButtons class="other" createOrder={async () => 'other'} onCancel={() => log.push('other canceled')} />
  </PayPalScriptProvider>
{/if}

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => (buttonsShown = !buttonsShown)}>Toggle buttons</button>
<button onclick={() => answer()}>Answer</button>
<button onclick={() => enable()}>Valid</button>
<button onclick={() => (disabled = !disabled)}>Disable</button>
<button onclick={() => (deferLoading = false)}>Do not defer</button>
<button onclick={() => (total += 5)}>More</button>
<button onclick={() => (buttons = { ...forCart('first'), style: { height: 40, layout: 'vertical' } })}
  >Same buttons</button
>
<button onclick={() => (buttons = forCart('second'))}>Other cart</button>
<button onclick={() => (buttons = { ...buttons, style: { color: 'black' } })}>Black</button>
<button onclick={() => (settings = { ...settings })}>Same settings</button>
<button onclick={() => (settings = { ...settings, currency: 'EUR' })}>Euro</button>
<button onclick={() => (settings = { ...settings, currency: 'USD' })}>Dollar</button>
<button onclick={() => (settings = { ...settings, clientId: undefined })}>No client</button>

<output>{log.join(' | ')}</output>
