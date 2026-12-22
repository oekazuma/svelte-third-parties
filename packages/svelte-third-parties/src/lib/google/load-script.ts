export function getDataLayer(name: string): unknown[] {
  const globals = window as unknown as Record<string, unknown[] | undefined>;
  return (globals[name] ??= []);
}

export type Gtag = (...command: unknown[]) => void;

export function createGtag(dataLayerName: string): Gtag {
  return function (..._command) {
    // gtag.js only processes `arguments` objects and ignores plain arrays
    // oxlint-disable-next-line prefer-rest-params
    getDataLayer(dataLayerName).push(arguments);
  };
}

/** `idle` waits until the page has loaded and the browser is idle, `interaction` until the visitor uses the page. */
export type LoadTrigger = 'idle' | 'interaction';

function waitFor(trigger: LoadTrigger, callback: () => void): () => void {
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

const initialized = new Set<string>();

/**
 * Runs `init` once per URL and then loads the script, unless the document already contains it.
 * Returns a function that cancels a load that still waits for its trigger.
 */
export function loadScript(
  url: URL,
  { nonce, trigger }: { nonce?: string; trigger?: LoadTrigger },
  init: () => void
): (() => void) | undefined {
  const isInDocument = () => Array.from(document.scripts).some((script) => script.src === url.href);
  if (isInDocument()) return;

  // A component that is mounted again before its trigger must not queue its commands twice.
  if (!initialized.has(url.href)) {
    init();
    initialized.add(url.href);
  }

  const load = () => {
    if (isInDocument()) return;
    const script = document.createElement('script');
    script.src = url.href;
    if (nonce) script.nonce = nonce;
    document.head.append(script);
  };

  if (trigger) return waitFor(trigger, load);
  load();
}
