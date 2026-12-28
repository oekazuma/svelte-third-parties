<script lang="ts">
  import type {
    Stripe,
    StripeCheckoutElementsSdk,
    StripeCheckoutElementsSdkOptions,
    StripeCheckoutSession,
    StripeElement
  } from '@stripe/stripe-js';
  import { untrack } from 'svelte';
  import { getUpdates, setProvider, type ElementFactory } from '../context.js';
  import { followStripe } from '../follow-stripe.svelte.js';
  import type { CheckoutElementsProviderProps, StripeUseCheckoutElementsResult } from './types.js';

  let { stripe, options, onError = console.error, children }: CheckoutElementsProviderProps = $props();

  let sdk = $state.raw<StripeCheckoutElementsSdk | null>(null);
  let answer = $state.raw<StripeUseCheckoutElementsResult>({ type: 'loading' });
  let room = $state.raw({});
  /** The `elementsOptions` that Stripe has. */
  let known = '{}';

  const source = followStripe(() => ({ stripe, onError }));
  const checkout = $derived<StripeUseCheckoutElementsResult>(
    source.error ? { type: 'error', error: source.error } : answer
  );
  const secret = $derived(options.clientSecret);
  const text = $derived(JSON.stringify(options.elementsOptions ?? {}));

  $effect(() => {
    // Nobody else handles it while Stripe loads
    Promise.resolve(secret).catch(() => {});
  });

  /** Starts the session and gives a function that ends it. */
  function start(stripe: Stripe) {
    let over = false;

    async function load() {
      const made = stripe.initCheckoutElementsSdk(options as StripeCheckoutElementsSdkOptions);
      sdk = made;
      known = text;
      const result = await made.loadActions();
      if (result.type === 'error') throw result.error;
      const { actions } = result;
      const show = (session: StripeCheckoutSession) => {
        if (!over) answer = { type: 'success', checkout: { ...session, ...made, ...actions } };
      };
      show(actions.getSession());
      made.on('change', show);
    }

    load().catch((error) => {
      if (over) return;
      answer = { type: 'error', error };
      source.fail(error);
    });
    return () => {
      over = true;
    };
  }

  $effect(() => {
    const { current } = source;
    sdk = null;
    answer = { type: 'loading' };
    if (current && secret) return untrack(() => start(current));
  });

  $effect(() => {
    const current = sdk;
    const now = text;
    untrack(() => {
      if (!current) return;
      const updates = getUpdates(options.elementsOptions ?? {}, known);
      known = now;
      try {
        if (updates?.appearance) current.changeAppearance(updates.appearance);
        if (updates?.fonts) current.loadFonts(updates.fonts);
      } catch (reason) {
        source.fail(reason);
      }
    });
  });

  /** Stripe has two methods for each element, such as `getPaymentElement` and `createPaymentElement`. */
  function createFactory(sdk: StripeCheckoutElementsSdk): ElementFactory {
    const methods = sdk as unknown as Record<string, ((options?: object) => StripeElement) | undefined>;
    const getName = (type: string) => `${type[0].toUpperCase()}${type.slice(1)}Element`;
    return {
      find: (type) => methods[`get${getName(type)}`]?.(),
      create(type, options) {
        const create = methods[`create${getName(type)}`];
        if (!create) throw new Error(`svelte-third-parties: ${getName(type)} has to be inside of Elements`);
        return create(options);
      }
    };
  }

  setProvider({
    get stripe() {
      return sdk && source.current;
    },
    get factory() {
      return sdk && createFactory(sdk);
    },
    get checkout() {
      return checkout;
    },
    get room() {
      return room;
    },
    makeRoom() {
      room = {};
    },
    fail: source.fail
  });
</script>

{@render children?.(checkout)}
