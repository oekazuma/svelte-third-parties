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

/** Runs `init` and then loads the script, unless the document already contains it. */
export function loadScript(url: URL, nonce: string | undefined, init: () => void): void {
  if (Array.from(document.scripts).some((script) => script.src === url.href)) return;

  init();

  const script = document.createElement('script');
  script.src = url.href;
  if (nonce) script.nonce = nonce;
  document.head.append(script);
}
