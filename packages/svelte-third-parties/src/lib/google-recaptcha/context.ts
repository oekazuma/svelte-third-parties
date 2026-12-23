import { getContext, setContext } from 'svelte';

export interface GoogleReCaptchaContext {
  /**
   * Resolves with a token for the action, which the server exchanges for the score. Loads the script first when that
   * has not happened yet. Rejects when that fails, when Google does not answer, and when the provider is removed.
   */
  executeRecaptcha: (action?: string) => Promise<string>;
  /** The element of the badge, as the provider got it. */
  readonly container: string | HTMLElement | undefined;
}

const KEY = Symbol('google-recaptcha');

export const setReCaptcha = (context: GoogleReCaptchaContext) => setContext(KEY, context);

/** Gives access to `executeRecaptcha`. Call it during the initialization of a component inside of `GoogleReCaptchaProvider`. */
export function useGoogleReCaptcha(): GoogleReCaptchaContext {
  const context = getContext<GoogleReCaptchaContext | undefined>(KEY);
  if (!context) throw new Error('svelte-third-parties: reCAPTCHA needs a GoogleReCaptchaProvider around the component');
  return context;
}
