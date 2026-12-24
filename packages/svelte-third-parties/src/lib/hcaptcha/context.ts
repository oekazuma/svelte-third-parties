import { getContext, setContext } from 'svelte';

export interface HCaptchaContext {
  readonly sitekey: string;
  /** Whether the widget is there. `executeInstance` does not need to wait for it. */
  readonly ready: boolean;
  /** The token, and `null` without one. */
  readonly token: string | null;
  /** The code of the latest failure, and `null` after a new call or a token. */
  readonly error: string | null;
  /**
   * Resolves with a new token. Loads the script first when that has not happened yet. When there is no token, it
   * resolves with `undefined`, and `error` and `onError` have the reason.
   */
  executeInstance: (config?: { rqdata?: string }) => Promise<string | undefined>;
  /** Clears the token, which the server can check only once. */
  resetInstance: () => void;
}

const KEY = Symbol('hcaptcha');

export const setHCaptcha = (context: HCaptchaContext) => setContext(KEY, context);

/** Gives access to the widget of `HCaptchaProvider`. Call it during the initialization of a component inside of it. */
export function useHCaptcha(): HCaptchaContext {
  const context = getContext<HCaptchaContext | undefined>(KEY);
  if (!context) throw new Error('svelte-third-parties: hCaptcha needs an HCaptchaProvider around the component');
  return context;
}
