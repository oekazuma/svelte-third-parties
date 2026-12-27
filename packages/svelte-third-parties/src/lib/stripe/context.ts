import type { Stripe, StripeElements } from '@stripe/stripe-js';
import { getContext, setContext } from 'svelte';

interface Provider {
  readonly stripe: Stripe | null;
  readonly elements: StripeElements | null;
  /** A new value each time an element has gone. */
  readonly room: object;
  makeRoom: () => void;
  fail: (reason: unknown) => void;
}

const PROVIDER = Symbol('stripe-elements');

export const setProvider = (provider: Provider) => setContext(PROVIDER, provider);

export function getProvider(name: string): Provider {
  const provider = getContext<Provider | undefined>(PROVIDER);
  if (!provider) throw new Error(`svelte-third-parties: ${name} has to be inside of Elements`);
  return provider;
}

/**
 * Gives access to the [Stripe object](https://docs.stripe.com/js) as `current`, which is `null` until the elements exist.
 * Call it during the initialization of a component inside of `Elements`.
 */
export function useStripe(): { readonly current: Stripe | null } {
  const provider = getProvider('useStripe');
  return {
    get current() {
      return provider.stripe;
    }
  };
}

/**
 * Gives access to the [elements object](https://docs.stripe.com/js/elements_object) as `current`, which is `null` until it exists.
 * Call it during the initialization of a component inside of `Elements`.
 */
export function useElements(): { readonly current: StripeElements | null } {
  const provider = getProvider('useElements');
  return {
    get current() {
      return provider.elements;
    }
  };
}

/** The options that differ from the former ones, which are JSON because the page can change an object in place. */
export function getUpdates<Options extends object>(options: Options, former: string): Partial<Options> | undefined {
  const before = JSON.parse(former);
  const changed = Object.entries(options).filter(
    ([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key])
  );
  return changed.length ? (Object.fromEntries(changed) as Partial<Options>) : undefined;
}
