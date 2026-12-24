import { requestSingle } from '../load-script.js';
import type { CalConfig, CalEvents, CalInit, CalUi, EmbedEvent } from './types.js';

export interface CalOptions {
  /** URL of `embed.js`, for a Cal.com of your own. A page has only one, so the first that loads is used for all. */
  embedJsUrl?: string;
  /** CSP nonce for the script element. */
  nonce?: string;
}

/** Takes the instructions of [Cal.com](https://cal.com/help/embedding/embed-instructions). */
export interface CalApi {
  (name: 'init', options: CalInit): void;
  /** Cal.com ignores the instruction when `namespace` is not that of `getCalApi`. */
  (name: 'init', namespace: string, options?: CalInit): void;
  (name: 'modal', options: { calLink: string; calOrigin?: string; config?: CalConfig }): void;
  (name: 'closeModal'): void;
  (
    name: 'floatingButton',
    options: {
      calLink: string;
      calOrigin?: string;
      config?: CalConfig;
      buttonText?: string;
      buttonPosition?: 'bottom-left' | 'bottom-right';
      buttonColor?: string;
      buttonTextColor?: string;
      hideButtonIcon?: boolean;
      attributes?: { id: string };
    }
  ): void;
  (name: 'inline', options: { elementOrSelector: string | HTMLElement; calLink: string; config?: CalConfig }): void;
  (name: 'preload' | 'prerender', options: { calLink: string; [option: string]: unknown }): void;
  (name: 'ui', options: CalUi): void;
  <Type extends keyof CalEvents | '*'>(
    name: 'on' | 'off',
    options: { action: Type; callback: (event: EmbedEvent<Type>) => void }
  ): void;
}

type Instructions = ((...instruction: unknown[]) => void) & { q: unknown[][] };

/** `window.Cal`. The snippet of Cal.com adds `ns` with its first call. */
type GlobalCal = Instructions & {
  ns?: Record<string, Instructions>;
  /** Exists as soon as `embed.js` has run. */
  instance?: object;
};

const scope = globalThis as unknown as { Cal?: GlobalCal };

/** Collects instructions in the way that `embed.js` expects. The script takes over the queues when it runs. */
function createCal(): GlobalCal {
  const ns: Record<string, Instructions> = {};
  const cal = (...instruction: unknown[]) => {
    const [name, namespace] = instruction;
    if (name === 'init' && typeof namespace === 'string') {
      const own = (ns[namespace] ??= Object.assign((...entry: unknown[]) => void own.q.push(entry), {
        q: [] as unknown[][]
      }));
      own.q.push(instruction);
      queue.push(['initNamespace', namespace]);
    } else queue.push(instruction);
  };
  const queue: unknown[][] = [];
  // With `loaded`, a snippet of Cal.com in the page does not add the script again
  return Object.assign(cal, { q: queue, ns, loaded: true });
}

export async function loadCal({
  embedJsUrl = 'https://app.cal.com/embed/embed.js',
  nonce
}: CalOptions): Promise<GlobalCal> {
  const url = new URL(embedJsUrl, document.baseURI);
  // The snippet of Cal.com adds the script with its first call
  if (scope.Cal && !scope.Cal.instance) scope.Cal('init', {});
  try {
    const load = requestSingle('script[src*="/embed/embed.js"]', () => !!scope.Cal?.instance, url, { nonce });
    scope.Cal ??= createCal();
    await load;
  } catch {
    throw new Error('svelte-third-parties: the script of Cal.com failed to load');
  }
  return scope.Cal;
}

/** The namespaces that show a booking page now. `embed.js` ignores a second one in the same namespace. */
const taken = new Set<string>();

/** The namespace itself, or one with a number when it already shows a booking page. */
export function takeNamespace(namespace: string) {
  let name = namespace;
  for (let number = 1; taken.has(name); number++) name = `${namespace}-${number}`;
  taken.add(name);
  return { name, release: () => taken.delete(name) };
}

export function useNamespace(cal: GlobalCal, namespace = '', init: object = {}): CalApi {
  if (!namespace) {
    cal('init', init);
    return cal as CalApi;
  }
  cal('init', namespace, init);
  return cal.ns![namespace] as CalApi;
}

/**
 * Loads the script of Cal.com and returns the function that takes its instructions, for popups, the floating button
 * and events. Call it in the browser. It rejects when the script fails to load, and the next call tries again.
 */
export async function getCalApi(options: (CalOptions & { namespace?: string }) | string = {}): Promise<CalApi> {
  const { namespace, ...rest } = typeof options === 'string' ? { embedJsUrl: options } : options;
  return useNamespace(await loadCal(rest), namespace);
}
