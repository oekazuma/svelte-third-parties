import { requestSingle } from '../load-script.js';
import type { EligiblePaymentMethodsOutput, ScriptOptions, SdkInstance } from './types.js';

interface PayPalNamespace {
  version?: string;
  createInstance(options: Record<string, unknown>): Promise<SdkInstance>;
}

const SCRIPT = 'script[src*="paypal.com/web-sdk/v6/core"]';

// Kept, because the script of the older SDK replaces `window.paypal`
let sdk: { paypal: PayPalNamespace; environment: ScriptOptions['environment'] } | undefined;

function hasRun() {
  if (sdk) return true;
  const scope = window as unknown as Record<string, PayPalNamespace | undefined>;
  for (const script of document.querySelectorAll<HTMLScriptElement>(SCRIPT)) {
    const paypal = scope[script.dataset.namespace || 'paypal'];
    if (!paypal?.version?.startsWith('6.')) continue;
    sdk = { paypal, environment: script.src.includes('.sandbox.') ? 'sandbox' : 'production' };
    return true;
  }
  return false;
}

let firstClient: string | undefined;

/** PayPal asks for the access to card fields and to the ways to pay once per page, for the first client ID. */
export function checkAccess(clientId: string): Error | null {
  firstClient ??= clientId;
  if (clientId === firstClient) return null;
  return new Error(
    'svelte-third-parties: this page already uses PayPal with another clientId. ' +
      'Load the page anew to use card fields or useEligibleMethods with this one.'
  );
}

/** Only the first script of the SDK counts on a page, also when a later one is for the other environment. */
export async function loadPayPal({
  environment,
  debug,
  dataNamespace,
  nonce
}: ScriptOptions): Promise<PayPalNamespace> {
  if (environment !== 'sandbox' && environment !== 'production') {
    throw new Error('svelte-third-parties: PayPalProvider needs the environment "sandbox" or "production"');
  }
  const url = new URL(`https://www.${environment === 'sandbox' ? 'sandbox.' : ''}paypal.com/web-sdk/v6/core`);
  if (debug) url.searchParams.set('debug', 'true');
  try {
    // With a name of its own, because the SDK does nothing when `window.paypal` is that of the older one
    await requestSingle(SCRIPT, hasRun, url, { nonce, 'data-namespace': dataNamespace || 'svelteThirdPartiesPayPal' });
  } catch {
    throw new Error('svelte-third-parties: the script of PayPal has failed to load');
  }
  if (sdk!.environment !== environment) {
    throw new Error(
      `svelte-third-parties: this page already uses PayPal with the environment "${sdk!.environment}". ` +
        `Load the page anew to use "${environment}".`
    );
  }
  return sdk!.paypal;
}

const requests = new WeakMap<SdkInstance, Map<string | undefined, Promise<EligiblePaymentMethodsOutput>>>();

/** One request for all components that ask for the same. After a failure the next one asks again. */
export function findEligibleMethods(sdkInstance: SdkInstance, payload: string | undefined) {
  let known = requests.get(sdkInstance);
  if (!known) requests.set(sdkInstance, (known = new Map()));
  let request = known.get(payload);
  if (!request) {
    request = sdkInstance.findEligibleMethods(payload && JSON.parse(payload));
    known.set(payload, request);
    request.catch(() => known.delete(payload));
  }
  return request;
}
