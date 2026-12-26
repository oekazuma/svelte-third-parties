import { addScript } from '../../load-script.js';
import type { PayPalNamespace, PayPalScriptOptions } from './types.js';

const toKebabCase = (name: string) =>
  name.replace(/[A-Z]+(?![a-z])|[A-Z]/g, (match, index) => (index ? '-' : '') + match.toLowerCase());

/**
 * The same text for the same values, also when their keys have another order. Of functions only their presence counts.
 * JSON alone fails for a `bigint` and for an object that contains itself, which `forceReRender` can have.
 */
export function toText(values: unknown): string {
  const seen = new Map<object, string>();
  return JSON.stringify(values, (_, value) => {
    if (typeof value === 'bigint') return `${value}n`;
    if (typeof value === 'function') return 'function';
    if (!value || typeof value !== 'object') return value;
    if (seen.has(value)) return seen.get(value);
    seen.set(value, `#${seen.size}`);
    return Array.isArray(value)
      ? value
      : Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)));
  });
}

/**
 * The URL and the attributes of the script as text, which is the same for the same options in another order. There is
 * none without a client ID.
 */
export function toScript({ environment, sdkBaseUrl, ...options }: PayPalScriptOptions): string | undefined {
  const url = new URL(sdkBaseUrl || `https://www.${environment === 'sandbox' ? 'sandbox.' : ''}paypal.com/sdk/js`);
  const attributes = new Map<string, string>();
  // Sorted, so that a list in `merchantId` always wins over `dataMerchantId`
  for (const [option, value] of Object.entries(options).sort()) {
    const text = String(value ?? '');
    if (!text) continue;
    const name = toKebabCase(option);
    if (name === 'merchant-id' && text.includes(',')) {
      url.searchParams.set(name, '*');
      attributes.set('data-merchant-id', text);
    } else if (name === 'crossorigin' || name.startsWith('data-')) {
      attributes.set(name, text);
    } else {
      url.searchParams.set(name, text);
    }
  }
  if (!url.searchParams.has('client-id')) return;
  url.searchParams.sort();
  return JSON.stringify([url.href, [...attributes].sort()]);
}

const sdks = new Map<string, { namespace: string; sdk: Promise<PayPalNamespace> }>();
let count = 0;

/**
 * Loads the script once for each set of options. Each gets a name of its own on `window`, because a script with the name
 * of another one takes away its buttons, and closes PayPal in the middle of a payment.
 */
export function loadSdk(script: string): Promise<PayPalNamespace> {
  const known = sdks.get(script);
  if (known) return known.sdk;

  const [url, entries] = JSON.parse(script) as [string, [string, string][]];
  const attributes = Object.fromEntries(entries);
  const namespace = attributes['data-namespace'] ?? `svelteThirdPartiesPayPalV5_${++count}`;
  // The page can choose one name for several sets of options. Only the last script works then.
  for (const [other, entry] of sdks) if (entry.namespace === namespace) sdks.delete(other);

  const sdk = addScript(new URL(url), {
    ...attributes,
    'data-namespace': namespace,
    nonce: attributes['data-csp-nonce']
  }).then(
    () => {
      const paypal = (window as unknown as Record<string, PayPalNamespace | undefined>)[namespace];
      if (paypal) return paypal;
      throw new Error('svelte-third-parties: PayPal did not run');
    },
    () => {
      throw new Error('svelte-third-parties: PayPal has failed to load. It refuses options that are wrong as well');
    }
  );
  sdks.set(script, { namespace, sdk });
  // So that the next call tries again
  sdk.catch(() => sdks.delete(script));
  return sdk;
}
