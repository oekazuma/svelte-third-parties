import { getContext, onMount, setContext } from 'svelte';
import { waitFor } from '../load-script.js';

export interface GoogleOAuthContext {
  readonly clientId: string;
  readonly locale: string | undefined;
  readonly scriptLoadedSuccessfully: boolean;
}

export interface Provider extends GoogleOAuthContext {
  /** Settles when the script has loaded or failed. */
  load(): Promise<void>;
}

const KEY = Symbol('google-oauth');

export const setProvider = (provider: Provider) => setContext(KEY, provider);

export function getProvider(name: string): Provider {
  const provider = getContext<Provider | undefined>(KEY);
  if (!provider) throw new Error(`svelte-third-parties: ${name} needs a GoogleOAuthProvider around the component`);
  return provider;
}

/**
 * Tells whether the script of Google has loaded, and loads it after the page. Call it during the initialization of a
 * component inside of `GoogleOAuthProvider`.
 */
export function useGoogleOAuth(): GoogleOAuthContext {
  const provider = getProvider('useGoogleOAuth');
  onMount(() => waitFor('idle', provider.load));
  return provider;
}
