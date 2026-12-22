/** `idle` waits until the page has loaded and the browser is idle, `interaction` until the visitor uses the page. */
export type LoadTrigger = 'idle' | 'interaction';

export function waitFor(trigger: LoadTrigger, callback: () => void): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  const run = () => {
    if (signal.aborted) return;
    controller.abort();
    callback();
  };

  if (trigger === 'interaction') {
    for (const type of ['pointerdown', 'pointermove', 'keydown', 'scroll']) {
      window.addEventListener(type, run, { signal, capture: true, passive: true });
    }
  } else {
    // Safari did not have `requestIdleCallback` for a long time
    const whenIdle = () => (window.requestIdleCallback ?? setTimeout)(run);
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle, { signal, once: true });
  }

  return () => controller.abort();
}

const loads = new WeakMap<HTMLScriptElement, Promise<Event>>();

export const findScript = (url: URL) => Array.from(document.scripts).find((script) => script.src === url.href);

export function addScript(url: URL, attributes: Record<string, unknown>): HTMLScriptElement {
  const script = document.createElement('script');
  script.src = url.href;
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null) continue;
    script.setAttribute(name, String(value));
    // Created scripts are `async` until the attribute has been set and removed again.
    if (value === false && !name.startsWith('data-')) script.removeAttribute(name);
  }

  const load = new Promise<Event>((resolve, reject) => {
    script.addEventListener('load', resolve);
    script.addEventListener('error', reject);
  });
  // The browser reports a script that fails. Not every caller needs to hear of it.
  load.catch(() => {});
  loads.set(script, load);

  document.head.append(script);
  return script;
}

/** Resolves when the script has run and rejects when it fails to load. */
export function whenLoaded(script: HTMLScriptElement): Promise<Event> {
  // A script in the HTML of the page may have loaded before anyone could listen, but not later than the page.
  const load =
    loads.get(script) ??
    new Promise<Event>((resolve) => {
      if (document.readyState === 'complete') resolve(new Event('load'));
      else window.addEventListener('load', resolve, { once: true });
    });
  loads.set(script, load);
  return load;
}

/** The scripts for which a `Script` component has run `onLoad`. Another component may have loaded them. */
export const reported = new WeakSet<HTMLScriptElement>();

const initialized = new Set<string>();

/**
 * Runs `init` once per URL and then loads the script, unless the document already contains it.
 * Returns a function that cancels a load that still waits for its trigger.
 */
export function loadScript(
  url: URL,
  { nonce, trigger }: { nonce?: string; trigger?: LoadTrigger },
  init: () => void = () => {}
): (() => void) | undefined {
  if (findScript(url)) return;

  // A component that is mounted again before its trigger must not queue its commands twice.
  if (!initialized.has(url.href)) {
    init();
    initialized.add(url.href);
  }

  const load = () => {
    if (!findScript(url)) addScript(url, { nonce });
  };

  if (trigger) return waitFor(trigger, load);
  load();
}
