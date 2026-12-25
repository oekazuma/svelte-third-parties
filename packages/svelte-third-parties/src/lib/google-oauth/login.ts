import { onMount } from 'svelte';
import { waitFor } from '../load-script.js';
import { getProvider } from './context.js';
import type {
  CodeResponse,
  NonOAuthError,
  OverridableTokenClientConfig,
  TokenResponse,
  UseGoogleLoginOptions
} from './types.js';

interface OAuth2 {
  initTokenClient(config: object): { requestAccessToken(override?: OverridableTokenClientConfig): void };
  initCodeClient(config: object): { requestCode(): void };
}

interface Client {
  settings: string;
  /** The options of the latest click. */
  asked: UseGoogleLoginOptions;
  ask: (overrideConfig?: OverridableTokenClientConfig) => void;
}

const oauth2 = () => (window as { google?: { accounts?: { oauth2?: OAuth2 } } }).google?.accounts?.oauth2;

/**
 * Returns a function that asks for access to the data of the visitor at Google. Call it on a click, because browsers
 * block the window otherwise. Call `useGoogleLogin` during the initialization of a component inside of
 * `GoogleOAuthProvider`, with a function when the options change. Only the flow for a token takes an `overrideConfig`.
 */
export function useGoogleLogin(
  options: UseGoogleLoginOptions | (() => UseGoogleLoginOptions)
): (overrideConfig?: OverridableTokenClientConfig) => void {
  const provider = getProvider('useGoogleLogin');
  const read = () => (typeof options === 'function' ? options() : options);
  let client: Client | undefined;
  let removed = false;

  // Ahead of the click, because browsers open a window only shortly after one
  onMount(() => {
    const stop = waitFor('idle', provider.load);
    return () => {
      removed = true;
      stop();
    };
  });

  function request(
    google: OAuth2,
    settings: string,
    asked: UseGoogleLoginOptions,
    overrideConfig?: OverridableTokenClientConfig
  ) {
    // Not for each click, because every client of Google leaves a listener on the window
    if (client?.settings !== settings) {
      const { flow, ...config } = JSON.parse(settings);
      const handlers = {
        callback(response: TokenResponse & CodeResponse) {
          if (response.error) own.asked.onError?.(response);
          else own.asked.onSuccess?.(response);
        },
        error_callback(error: NonOAuthError) {
          // All clients share one window, so a former one takes it for closed when the present one has its answer
          if (client === own) own.asked.onNonOAuthError?.(error);
        }
      };
      let ask: Client['ask'];
      if (flow === 'auth-code') {
        const code = google.initCodeClient({ ...config, ...handlers });
        ask = () => code.requestCode();
      } else {
        const token = google.initTokenClient({ ...config, ...handlers });
        ask = (overrideConfig) => token.requestAccessToken(overrideConfig);
      }
      const own: Client = { settings, asked, ask };
      client = own;
    }
    client.asked = asked;
    client.ask(overrideConfig);
  }

  return (overrideConfig?: OverridableTokenClientConfig) => {
    // The options can change before the script or the answer of Google arrives, and both belong to the click
    const asked = { ...read() };
    const overrides = overrideConfig && { ...overrideConfig };
    const { overrideScope, scope = '', ...rest } = asked;
    // As text, which leaves out the functions
    const settings = JSON.stringify({
      ...rest,
      client_id: provider.clientId,
      scope: overrideScope ? scope : `openid profile email ${scope}`.trim()
    });
    const google = oauth2();
    if (google) return request(google, settings, asked, overrides);
    void provider.load().then(() => {
      if (removed) return;
      const loaded = oauth2();
      if (loaded) request(loaded, settings, asked, overrides);
      else asked.onNonOAuthError?.({ type: 'unknown' });
    });
  };
}

interface Granted {
  scope?: string;
}

const granted = (response: Granted | undefined, scopes: string[]) => {
  const all = response?.scope?.split(' ') ?? [];
  // As Google does
  const asked = scopes.map((scope) => scope.trim()).filter(Boolean);
  return { asked, allowed: asked.filter((scope) => all.includes(scope)) };
};

/** Tells whether the visitor has allowed all of the scopes. Visitors can refuse single ones. */
export function hasGrantedAllScopesGoogle(
  response: Granted | undefined,
  firstScope: string,
  ...restScopes: string[]
): boolean {
  const { asked, allowed } = granted(response, [firstScope, ...restScopes]);
  return allowed.length > 0 && allowed.length === asked.length;
}

/** Tells whether the visitor has allowed at least one of the scopes. */
export function hasGrantedAnyScopeGoogle(
  response: Granted | undefined,
  firstScope: string,
  ...restScopes: string[]
): boolean {
  return granted(response, [firstScope, ...restScopes]).allowed.length > 0;
}
