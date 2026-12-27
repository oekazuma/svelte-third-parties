<script lang="ts">
  import type { Stripe, StripeElements } from '@stripe/stripe-js';
  import { untrack } from 'svelte';
  import { getUpdates, setProvider } from './context.js';
  import type { ElementsProps } from './types.js';

  let { stripe, options = {}, onError = console.error, children }: ElementsProps = $props();

  let instance = $state.raw<Stripe | null>(null);
  let elements = $state.raw<StripeElements | null>(null);
  let room = $state.raw({});
  /** What Stripe has. */
  let known: { instance: Stripe; clientSecret?: string; options: string } | undefined;

  // A page that spreads its props replaces all of them at once, and often with the same values
  const source = $derived(stripe);
  const text = $derived(JSON.stringify(options));

  function fail(reason: unknown) {
    untrack(() => onError(reason instanceof Error ? reason : new Error(String(reason))));
  }

  $effect(() => {
    let current = true;
    instance = null;
    Promise.resolve(source).then(
      (value) => {
        if (current) instance = value;
      },
      (reason) => {
        if (current) fail(reason);
      }
    );
    return () => {
      current = false;
    };
  });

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
    const current = instance;
    const now = text;
    untrack(() => {
      try {
        apply(current, now);
      } catch (reason) {
        fail(reason);
      }
    });
  });

  setProvider({
    get stripe() {
      return elements && instance;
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
    fail
  });
</script>

{@render children?.({ stripe: elements && instance, elements })}
