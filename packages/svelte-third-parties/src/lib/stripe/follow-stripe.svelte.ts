import type { Stripe } from '@stripe/stripe-js';
import { untrack } from 'svelte';
import type { ProviderProps } from './types.js';

/** Follows the `stripe` of a provider, which can be a promise and can change. */
export function followStripe(getProps: () => Required<Pick<ProviderProps, 'stripe' | 'onError'>>) {
  let instance = $state.raw<Stripe | null>(null);
  let error = $state.raw<Error | null>(null);
  // A page that spreads its props replaces all of them at once, and often with the same values
  const source = $derived(getProps().stripe);

  function fail(reason: unknown) {
    // Some errors of Stripe are plain objects
    const error = reason instanceof Error ? reason : new Error((reason as Error | null)?.message ?? String(reason));
    untrack(() => getProps().onError(error));
    return error;
  }

  $effect(() => {
    let current = true;
    instance = null;
    error = null;
    Promise.resolve(source).then(
      (value) => {
        if (current) instance = value;
      },
      (reason) => {
        if (current) error = fail(reason);
      }
    );
    return () => {
      current = false;
    };
  });

  return {
    get current() {
      return instance;
    },
    /** Why there is none. */
    get error() {
      return error;
    },
    fail
  };
}
