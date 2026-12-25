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

/** Runs `callback` when the element comes near the viewport. Returns a function that cancels it. */
export function whenNear(element: Element, callback: () => void): () => void {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      callback();
    },
    { rootMargin: '400px' }
  );
  observer.observe(element);
  return () => observer.disconnect();
}

/** The scripts by URL, not by element, because a script can remove its own element. */
const loads = new Map<string, Promise<Event>>();

/** The URLs for which a `Script` component has run `onLoad`. Another component may have loaded them. */
export const reported = new Set<string>();

export const isOnPage = (url: URL) =>
  loads.has(url.href) || Array.from(document.scripts).some((script) => script.src === url.href);

/** Adds the script also when the page has one with the same URL. */
export function addScript(url: URL, attributes: Record<string, unknown>): Promise<Event> {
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
    script.addEventListener('error', (event) => {
      // So that the next component tries again
      script.remove();
      loads.delete(url.href);
      reject(event);
    });
  });
  // The browser reports a script that fails. Not every caller needs to hear of it.
  load.catch(() => {});
  loads.set(url.href, load);

  document.head.append(script);
  return load;
}

/** Adds the script unless the page has it. Resolves when it has run and rejects when it fails to load. */
export function requestScript(url: URL, attributes: Record<string, unknown>): Promise<Event> {
  const known = loads.get(url.href);
  if (known) return known;
  if (!isOnPage(url)) return addScript(url, attributes);

  // It may have loaded before anyone could listen, but not later than the page that contains it.
  const load = new Promise<Event>((resolve) => {
    if (document.readyState === 'complete') resolve(new Event('load'));
    else window.addEventListener('load', resolve, { once: true });
  });
  loads.set(url.href, load);
  return load;
}

const singles = new Map<string, Promise<void>>();

/**
 * Loads a script that a page may run only once. When the page has added one itself, whatever its URL, that one is used,
 * unless it fails. One with `integrity` has no replacement, because the page wants only the code that it has checked.
 */
export function requestSingle(
  selector: string,
  hasRun: () => boolean,
  url: URL,
  attributes: Record<string, unknown>
): Promise<void> {
  const known = singles.get(selector);
  if (known) return known;

  const load = (async () => {
    const existing = Array.from(document.querySelectorAll<HTMLScriptElement>(selector));
    const pinned = existing.some((script) => script.integrity);
    if (existing.length && !hasRun()) {
      const ends = existing.map(
        (script) =>
          new Promise<unknown>((resolve) => {
            script.addEventListener('load', resolve);
            script.addEventListener('error', resolve);
          })
      );
      // There is no event any more when it has failed before, and the page does not finish loading without it
      const limit = new Promise<unknown>((resolve) => {
        // A slow one that is pinned gets more time, because nothing else takes its place
        if (document.readyState === 'complete') setTimeout(resolve, pinned ? 10_000 : 3000);
        else window.addEventListener('load', resolve, { once: true });
      });
      await Promise.race([Promise.all(ends), limit]);
      if (!hasRun()) {
        if (pinned) throw new Error('svelte-third-parties: a pinned script failed');
        // `requestScript` adds no script while the page has one with the same URL. A slow one still runs.
        for (const script of existing) script.remove();
      }
    }
    if (!hasRun()) await requestScript(url, attributes);
    if (!hasRun()) {
      // For example when something else has answered in place of the vendor. The next call loads it again.
      loads.delete(url.href);
      document.querySelector(`script[src="${url.href}"]`)?.remove();
      throw new Error(`svelte-third-parties: ${url.href} did not run`);
    }
  })();
  singles.set(selector, load);
  // So that the next call tries again
  load.catch(() => singles.delete(selector));
  return load;
}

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
  if (isOnPage(url)) return;

  // A component that is mounted again before its trigger must not queue its commands twice.
  if (!initialized.has(url.href)) {
    init();
    initialized.add(url.href);
  }

  const load = () => {
    if (!isOnPage(url)) addScript(url, { nonce });
  };

  if (trigger) return waitFor(trigger, load);
  load();
}
