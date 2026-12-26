import { getContext, onMount, setContext } from 'svelte';
import { waitFor } from '../load-script.js';
import type {
  EligiblePaymentMethodsOutput,
  FindEligiblePaymentMethodsResponse,
  INSTANCE_LOADING_STATE,
  SdkInstance
} from './types.js';

export interface PayPalContext {
  /** For what the components do not cover. `null` until PayPal has loaded. */
  readonly sdkInstance: SdkInstance | null;
  readonly loadingStatus: INSTANCE_LOADING_STATE;
  readonly error: Error | null;
  /** `false` during server-side rendering and hydration. */
  readonly isHydrated: boolean;
  /**
   * The last answer to `useEligibleMethods` in the provider, or that of `eligibleMethodsResponse`. `null` without one.
   */
  readonly eligiblePaymentMethods: EligiblePaymentMethodsOutput | null;
}

export interface Provider extends PayPalContext {
  readonly eligibleMethodsResponse?: FindEligiblePaymentMethodsResponse;
  /** Why this client ID gets no card fields and no list of the ways to pay. Buttons work. */
  readonly accessError: Error | null;
  /**
   * Loads PayPal unless that has happened. Tries again after a failure, unless the one that the caller knows, `null` for
   * none, is an older one.
   */
  load(failure?: Error | null): void;
  /** Gives an answer to the parts that show it. */
  share(sdkInstance: SdkInstance, methods: EligiblePaymentMethodsOutput): void;
}

const KEY = Symbol('paypal');

export const setProvider = (provider: Provider) => setContext(KEY, provider);

export function getProvider(name: string): Provider {
  const provider = getContext<Provider | undefined>(KEY);
  if (!provider) throw new Error(`svelte-third-parties: ${name} needs a PayPalProvider around the component`);
  return provider;
}

/**
 * Gives access to the SDK of PayPal and loads it after the page. Call it during the initialization of a component inside
 * of `PayPalProvider`.
 */
export function usePayPal(): PayPalContext {
  const provider = getProvider('usePayPal');
  onMount(() => {
    const failure = provider.error;
    return waitFor('idle', () => provider.load(failure));
  });
  return provider;
}
