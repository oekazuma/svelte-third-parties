import { addScript } from '../../load-script.js';
import type { PayPalNamespace, PayPalScriptOptions } from './types.js';

const toKebabCase = (name: string) =>
  name.replace(/[A-Z]+(?![a-z])|[A-Z]/g, (match, index) => (index ? '-' : '') + match.toLowerCase());

/**
 * The same text for the same values, also when their keys have another order. Of functions only their presence counts.
 * JSON alone fails for a `bigint` and for an object that contains itself, which `forceReRender` can have.
 */
export function toText(value: unknown, around: object[] = []): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'function') return 'function';
  if (!value || typeof value !== 'object') return String(value);
  if (around.includes(value)) return `#${around.indexOf(value)}`;
  // For example a `Date`, which has no entries
  if ('toJSON' in value && typeof value.toJSON === 'function') return toText(value.toJSON(), [...around, value]);
  if (Array.isArray(value)) return `[${value.map((entry) => toText(entry, [...around, value]))}]`;
  const entries = Object.entries(value)
    .filter(([, entry]) => entry !== undefined)
    .map(([name, entry]) => `${JSON.stringify(name)}:${toText(entry, [...around, value])}`);
  return `{${entries.sort()}}`;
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
  // The page can choose one name for several sets of options. Only the script that runs last works then, so the next one
  // waits for it.
  let former: Promise<unknown> | undefined;
  for (const [other, entry] of sdks) {
    if (entry.namespace !== namespace) continue;
    former = entry.sdk.catch(() => {});
    sdks.delete(other);
  }

  const read = () => (window as unknown as Record<string, PayPalNamespace | undefined>)[namespace];
  const load = async () => {
    await former;
    const before = read();
    await addScript(new URL(url), {
      ...attributes,
      'data-namespace': namespace,
      nonce: attributes['data-csp-nonce']
    }).catch(() => {
      throw new Error('svelte-third-parties: PayPal has failed to load. It refuses options that are wrong as well');
    });
    const paypal = read();
    if (paypal && paypal !== before) return paypal;
    throw new Error('svelte-third-parties: PayPal did not run');
  };
  const entry = { namespace, sdk: load() };
  sdks.set(script, entry);
  // So that the next call tries again
  entry.sdk.catch(() => {
    if (sdks.get(script) === entry) sdks.delete(script);
  });
  return entry.sdk;
}
