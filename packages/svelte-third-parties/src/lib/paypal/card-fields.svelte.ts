import { getContext, onMount, setContext } from 'svelte';
import type {
  CardFieldType,
  OneTimePaymentFlowResponse,
  SavePaymentFlowResponse,
  SubmitOptions,
  UsePayPalCardFieldsOneTimePaymentSessionResult,
  UsePayPalCardFieldsSavePaymentSessionResult
} from './types.js';

export type CardFieldsSessionType = 'one-time-payment' | 'save-payment';

interface CardFields {
  readonly error: Error | null;
  /** Whether the card is for a payment or to be saved. The last call counts. */
  use(type: CardFieldsSessionType): void;
  load(): void;
  /** Shows the field in `box`. Returns a function that takes it away. `options` are text. */
  show(type: CardFieldType, options: string, box: HTMLElement): (() => void) | undefined;
  /** Draws the fields anew when the one of this type has other options. */
  compare(type: CardFieldType, options: string): void;
  submit(type: CardFieldsSessionType, id: string | Promise<string>, options?: SubmitOptions): Promise<unknown>;
}

const KEY = Symbol('paypal card fields');

export const setCardFields = (fields: CardFields) => setContext(KEY, fields);

export function getCardFields(name: string): CardFields {
  const fields = getContext<CardFields | undefined>(KEY);
  if (!fields) throw new Error(`svelte-third-parties: ${name} needs a PayPalCardFieldsProvider around the component`);
  return fields;
}

export const toError = (reason: unknown) => (reason instanceof Error ? reason : new Error(String(reason)));

function createSubmit<Response>(name: string, type: CardFieldsSessionType) {
  const fields = getCardFields(name);
  let submitResponse = $state.raw<Response | null>(null);
  let error = $state.raw<Error | null>(null);

  onMount(() => fields.use(type));

  return {
    get submitResponse() {
      return submitResponse;
    },
    get error() {
      return error;
    },
    async submit(id: string | Promise<string>, options?: SubmitOptions): Promise<Response | undefined> {
      try {
        const response = (await fields.submit(type, id, options)) as Response;
        submitResponse = response;
        error = null;
        return response;
      } catch (reason) {
        submitResponse = null;
        error = toError(reason);
      }
    }
  };
}

/** Says why there are no fields. Call it during the initialization of a component inside of `PayPalCardFieldsProvider`. */
export function usePayPalCardFields(): { readonly error: Error | null } {
  return getCardFields('usePayPalCardFields');
}

/**
 * Takes a payment with the card of the fields. Call it during the initialization of a component inside of
 * `PayPalCardFieldsProvider`.
 */
export const usePayPalCardFieldsOneTimePaymentSession = (): UsePayPalCardFieldsOneTimePaymentSessionResult =>
  createSubmit<OneTimePaymentFlowResponse>('usePayPalCardFieldsOneTimePaymentSession', 'one-time-payment');

/**
 * Saves the card of the fields for later payments. Call it during the initialization of a component inside of
 * `PayPalCardFieldsProvider`.
 */
export const usePayPalCardFieldsSavePaymentSession = (): UsePayPalCardFieldsSavePaymentSessionResult =>
  createSubmit<SavePaymentFlowResponse>('usePayPalCardFieldsSavePaymentSession', 'save-payment');
