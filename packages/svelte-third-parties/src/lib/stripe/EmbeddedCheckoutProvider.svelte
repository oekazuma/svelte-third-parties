<script lang="ts">
  import type { Stripe, StripeEmbeddedCheckoutOptions } from '@stripe/stripe-js';
  import { setContext, untrack } from 'svelte';
  import { EMBEDDED, takeTurn, type EmbeddedPage } from './embedded-context.js';
  import { followStripe } from './follow-stripe.svelte.js';
  import type { EmbeddedCheckoutProviderProps } from './types.js';

  type Handler = Exclude<keyof EmbeddedCheckoutProviderProps['options'], 'clientSecret' | 'fetchClientSecret'>;

  let { stripe, options, onError = console.error, children }: EmbeddedCheckoutProviderProps = $props();

  let page = $state.raw<EmbeddedPage | null>(null);

  const source = followStripe(() => ({ stripe, onError }));
  const secret = $derived(options.clientSecret);
  // Not the function, because a page often creates a new one each time, which would start another session
  const fetches = $derived(!!options.fetchClientSecret);

  function getOptions(fetchClientSecret: () => Promise<string>): StripeEmbeddedCheckoutOptions {
    const { clientSecret } = options;
    const names = (Object.keys(options) as Handler[]).filter((name) => /^on[A-Z]/.test(name) && options[name]);
    const latest = names.map((name) => [name, (event: never) => options[name]?.(event)]);
    return {
      ...(clientSecret && { clientSecret }),
      ...(fetches && { fetchClientSecret }),
      ...Object.fromEntries(latest)
    };
  }

  $effect(() => {
    const { current } = source;
    page = null;
    if (!current || !(secret || fetches)) return;

    let over = false;
    let leave = () => {};
    const left = new Promise<void>((resolve) => (leave = resolve));

    function end() {
      over = true;
      leave();
    }

    function refuse(reason: unknown) {
      if (over) return;
      end();
      page = null;
      source.fail(reason);
    }

    async function fetchClientSecret() {
      try {
        return await options.fetchClientSecret!();
      } catch (reason) {
        refuse(reason);
        // Stripe would throw the error once more, outside of any call
        return new Promise<never>(() => {});
      }
    }

    async function show(stripe: Stripe) {
      if (over) return;
      const made = await stripe.createEmbeddedCheckoutPage(untrack(() => getOptions(fetchClientSecret)));
      if (!over) {
        page = {
          mount: (box) => made.mount(box),
          // Stripe throws when the page is gone already
          unmount: () => over || made.unmount()
        };
        await left;
      }
      made.destroy();
    }

    takeTurn(() => show(current)).catch(refuse);
    return end;
  });

  setContext(EMBEDDED, {
    get page() {
      return page;
    },
    fail: source.fail
  });
</script>

{@render children?.()}
