<script lang="ts">
  import { page } from '$app/state';
  import { loadStripe } from '@stripe/stripe-js';
  import {
    EmbeddedCheckout,
    EmbeddedCheckoutProvider,
    type EmbeddedCheckoutProviderProps
  } from 'svelte-third-parties/stripe';
  import { fade } from 'svelte/transition';

  const stripe = loadStripe('pk_test_first');

  let log = $state<string[]>([]);
  let shown = $state(!page.url.searchParams.has('waits'));
  let inner = $state(true);
  let turn = $state(0);
  let handler = $state('first');
  let secret = $state<EmbeddedCheckoutProviderProps['options']>({ clientSecret: 'cs_1_secret_1' });

  const onComplete = $derived.by(() => {
    const name = handler;
    return () => log.push(`${name}: complete`);
  });

  async function getSecret() {
    log.push('asked');
    return 'cs_3_secret_3';
  }
</script>

{#if shown}
  {#key turn}
    <div out:fade={{ duration: 300 }}>
      <EmbeddedCheckoutProvider
        {stripe}
        options={{ ...secret, onComplete }}
        onError={(error) => log.push(`error: ${error.message}`)}
      >
        {#if inner}<EmbeddedCheckout id="checkout" class="page" />{/if}
      </EmbeddedCheckoutProvider>
    </div>
  {/key}
{/if}

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => (inner = !inner)}>Toggle inner</button>
<button onclick={() => turn++}>Next turn</button>
<button onclick={() => (handler = 'second')}>Other handler</button>
<button onclick={() => (secret = { clientSecret: 'cs_2_secret_2' })}>Other session</button>
<button onclick={() => (secret = { clientSecret: null })}>No secret</button>
<button onclick={() => (secret = { fetchClientSecret: () => getSecret() })}>Fetch</button>
<button onclick={() => (secret = { fetchClientSecret: () => Promise.reject(new Error('no session')) })}>
  Failing fetch
</button>
<button onclick={() => (secret = { clientSecret: 'wrong' })}>Wrong secret</button>

<output>{log.join('\n')}</output>
