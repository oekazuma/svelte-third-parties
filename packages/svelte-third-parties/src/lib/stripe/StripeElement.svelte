<script lang="ts">
  import type { StripeElement } from '@stripe/stripe-js';
  import { untrack } from 'svelte';
  import { getProvider, getUpdates } from './context.js';
  import type { ElementType } from './types.js';

  interface Props {
    type: ElementType;
    id?: string;
    class?: string;
    options?: object;
    [handler: `on${string}`]: ((event: never) => unknown) | undefined;
  }

  /** The overloads of Stripe have one signature for each type. */
  interface AnyElement {
    on(event: string, handler: (event: unknown) => void): void;
    off(event: string, handler: (event: unknown) => void): void;
    update(options: object): void;
  }

  /** Stripe refuses to make these while one of the others is there. */
  const RIVALS: Partial<Record<ElementType, ElementType[]>> = {
    card: ['cardNumber', 'cardExpiry', 'cardCvc'],
    cardNumber: ['card'],
    cardExpiry: ['card'],
    cardCvc: ['card'],
    contactDetails: ['linkAuthentication'],
    linkAuthentication: ['contactDetails']
  };

  let { type, id, class: className, options = {}, ...handlers }: Props = $props();

  let box: HTMLElement;

  const name = untrack(() => `${type[0].toUpperCase()}${type.slice(1)}Element`);
  const provider = getProvider(name);
  const text = $derived(JSON.stringify(options));
  // Only these, because Stripe acts differently when the page listens, for example to clicks
  const given = $derived(
    Object.entries(handlers)
      .filter(([name, handler]) => /^on[A-Z]/.test(name) && handler)
      .map(([name]) => name)
      .join()
  );

  $effect(() => {
    const { elements } = provider;
    if (!elements) return;

    let element: StripeElement;
    try {
      const rival = [type, ...(RIVALS[type] ?? [])].find((type) => elements.getElement(type as 'payment'));
      if (rival) {
        // The former element is still there during a page transition
        void provider.room;
        console.warn(`svelte-third-parties: ${name} waits until the ${rival} element in the same Elements is gone`);
        return;
      }
      const create = elements.create as (type: string, options: object) => StripeElement;
      element = create.call(
        elements,
        type,
        untrack(() => options)
      );
    } catch (reason) {
      // Tries again with other options
      void text;
      provider.fail(reason);
      return;
    }
    element.mount(box);
    const { on, off, update } = element as unknown as AnyElement;

    let known = untrack(() => text);
    $effect(() => {
      const now = text;
      untrack(() => {
        try {
          const updates = getUpdates(options, known);
          if (updates) update.call(element, updates);
          known = now;
        } catch (reason) {
          provider.fail(reason);
        }
      });
    });

    $effect(() => {
      const names = given.split(',').filter(Boolean) as `on${string}`[];
      const listeners = names.map((name) => {
        const event = name.slice(2).toLowerCase();
        const run = (value: unknown) => {
          const argument = name === 'onReady' && type !== 'expressCheckout' ? element : value;
          (handlers[name] as ((event: unknown) => unknown) | undefined)?.(argument);
        };
        on.call(element, event, run);
        return () => off.call(element, event, run);
      });
      return () => listeners.forEach((remove) => remove());
    });

    return () => {
      element.destroy();
      provider.makeRoom();
    };
  });
</script>

<div bind:this={box} {id} class={className}></div>
