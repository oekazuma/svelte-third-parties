export function getDataLayer(name: string): unknown[] {
  const globals = window as unknown as Record<string, unknown[] | undefined>;
  return (globals[name] ??= []);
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
