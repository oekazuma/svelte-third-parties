import { getProvider } from '../context.js';
import type { StripeUseCheckoutElementsResult } from './types.js';

/**
 * Gives access to the Checkout Session: `type` is `loading`, `success` or `error`, and with `success` there is `checkout`.
 * Call it during the initialization of a component inside of `CheckoutElementsProvider`, and read the values from the
 * object, because they change.
 */
export function useCheckoutElements(): StripeUseCheckoutElementsResult {
  const provider = getProvider('useCheckoutElements');
  if (!('checkout' in provider)) {
    throw new Error('svelte-third-parties: useCheckoutElements has to be inside of CheckoutElementsProvider');
  }
  const read = () => provider.checkout as { type: string; checkout?: object; error?: object };
  return {
    get type() {
      return read().type;
    },
    get checkout() {
      return read().checkout;
    },
    get error() {
      return read().error;
    }
  } as StripeUseCheckoutElementsResult;
}
