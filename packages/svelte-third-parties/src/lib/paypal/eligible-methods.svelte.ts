import { onMount } from 'svelte';
import { waitFor } from '../load-script.js';
import { toError } from './card-fields.svelte.js';
import { getProvider } from './context.js';
import { findEligibleMethods } from './sdk.js';
import type {
  EligiblePaymentMethodsOutput,
  SdkInstance,
  UseEligibleMethodsOptions,
  UseEligibleMethodsResult
} from './types.js';

/**
 * Asks PayPal which ways to pay the visitor has. Call it during the initialization of a component inside of
 * `PayPalProvider`, with a function when the options change.
 */
export function useEligibleMethods(
  options: UseEligibleMethodsOptions | (() => UseEligibleMethodsOptions) = {}
): UseEligibleMethodsResult {
  const provider = getProvider('useEligibleMethods');
  const payload = $derived(JSON.stringify((typeof options === 'function' ? options() : options).payload));
  let last = $state.raw<{
    sdkInstance: SdkInstance;
    payload?: string;
    methods?: EligiblePaymentMethodsOutput;
    error?: Error;
  }>();

  const answer = $derived(last?.sdkInstance === provider.sdkInstance && last?.payload === payload ? last : undefined);
  const error = $derived(provider.error ?? provider.accessError ?? answer?.error ?? null);

  onMount(() => {
    const failure = provider.error;
    return waitFor('idle', () => provider.load(failure));
  });

  $effect(() => {
    const { sdkInstance, eligibleMethodsResponse } = provider;
    const asked = payload;
    if (!sdkInstance || provider.accessError) return;
    let current = true;
    const ask = async () =>
      !asked && eligibleMethodsResponse
        ? sdkInstance.hydrateEligibleMethods(eligibleMethodsResponse)
        : findEligibleMethods(sdkInstance, asked);
    ask().then(
      (methods) => {
        if (!current) return;
        last = { sdkInstance, payload: asked, methods };
        provider.share(sdkInstance, methods);
      },
      (reason) => {
        if (current) last = { sdkInstance, payload: asked, error: toError(reason) };
      }
    );
    return () => {
      current = false;
    };
  });

  return {
    get eligiblePaymentMethods() {
      return answer?.methods ?? null;
    },
    get isLoading() {
      return !error && !answer;
    },
    get error() {
      return error;
    }
  };
}
