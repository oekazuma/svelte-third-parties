<script lang="ts">
  import type { Stripe, StripeElements } from '@stripe/stripe-js';
  import { untrack } from 'svelte';
  import { getUpdates, setProvider, type ElementFactory } from './context.js';
  import { followStripe } from './follow-stripe.svelte.js';
  import type { ElementsProps } from './types.js';

  let { stripe, options = {}, onError = console.error, children }: ElementsProps = $props();

  let elements = $state.raw<StripeElements | null>(null);
  let room = $state.raw({});
  /** What Stripe has. */
  let known: { instance: Stripe; clientSecret?: string; options: string } | undefined;

  const source = followStripe(() => ({ stripe, onError }));
  const text = $derived(JSON.stringify(options));

  function createFactory(elements: StripeElements): ElementFactory {
    const { create, getElement } = elements as unknown as {
      create: ElementFactory['create'];
      getElement: ElementFactory['find'];
    };
    return { create: create.bind(elements), find: getElement.bind(elements) };
  }

  function apply(instance: Stripe | null, text: string) {
    const { clientSecret } = options;
    if (elements && known?.instance === instance && known.clientSecret === clientSecret) {
      const updates = getUpdates(options, known.options);
      if (updates) elements.update(updates);
    } else {
      // Nobody must pay with the former ones when Stripe refuses the new options
      elements = null;
      if (!instance) return;
      elements = instance.elements(options as Parameters<Stripe['elements']>[0]);
    }
    known = { instance, clientSecret, options: text };
  }

  $effect(() => {
    const { current } = source;
    const now = text;
    untrack(() => {
      try {
        apply(current, now);
      } catch (reason) {
        source.fail(reason);
      }
    });
  });

  setProvider({
    get stripe() {
      return elements && source.current;
    },
    get factory() {
      return elements && createFactory(elements);
    },
    get elements() {
      return elements;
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

{@render children?.({ stripe: elements && source.current, elements })}
