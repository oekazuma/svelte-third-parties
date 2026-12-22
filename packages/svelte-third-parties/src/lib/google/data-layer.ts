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
