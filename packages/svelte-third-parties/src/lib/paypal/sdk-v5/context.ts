import { getContext, onMount, setContext } from 'svelte';
import { waitFor } from '../../load-script.js';
import type { PayPalNamespace, PayPalScriptOptions, SCRIPT_LOADING_STATE, ScriptReducerAction } from './types.js';

export interface PayPalScriptState {
  readonly options: PayPalScriptOptions;
  readonly loadingStatus: SCRIPT_LOADING_STATE;
  readonly loadingStatusErrorMessage: string | undefined;
  readonly isInitial: boolean;
  readonly isPending: boolean;
  readonly isResolved: boolean;
  readonly isRejected: boolean;
  /** For what the components do not cover, for example `sdk.Marks`. `null` until PayPal has loaded. */
  readonly sdk: PayPalNamespace | null;
}

export interface Provider extends PayPalScriptState {
  readonly error: Error | null;
  /**
   * Loads PayPal unless the page wants to wait. Tries again only after `failure`, the error that was there when the
   * component appeared. Otherwise the ones that have waited for the first try would each begin another.
   */
  request(failure: Error | null): void;
  dispatch(action: ScriptReducerAction): void;
}

const KEY = Symbol('paypal-v5');

export const setProvider = (provider: Provider) => setContext(KEY, provider);

export function getProvider(name: string): Provider {
  const provider = getContext<Provider | undefined>(KEY);
  if (!provider) throw new Error(`svelte-third-parties: ${name} needs a PayPalScriptProvider around the component`);
  return provider;
}

/**
 * Tells whether PayPal has loaded, and changes its options. Loads it after the page. Call it during the initialization of
 * a component inside of `PayPalScriptProvider`.
 */
export function usePayPalScriptReducer(): [PayPalScriptState, (action: ScriptReducerAction) => void] {
  const provider = getProvider('usePayPalScriptReducer');
  onMount(() => {
    const failure = provider.error;
    return waitFor('idle', () => provider.request(failure));
  });
  return [provider, provider.dispatch];
}
