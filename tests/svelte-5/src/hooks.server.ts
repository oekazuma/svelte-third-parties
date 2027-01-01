import { createProxy } from 'svelte-third-parties/proxy';

// The services are a route of this app, so that no test reaches the real ones
const upstream = 'http://localhost:4000/upstream';

// The address for Google follows from the ID, so requests to it are turned back to that route too
const { fetch } = globalThis;
globalThis.fetch = (input, init) => {
  const { hostname, pathname, search } = new URL(input instanceof Request ? input.url : input);
  if (!hostname.endsWith('.fps.goog')) return fetch(input, init);
  return fetch(`${upstream}/google/${hostname}${pathname}${search}`, init);
};

export const handle = createProxy({
  plausible: { src: `${upstream}/js/pa-madeup.js`, scriptPath: '/tide/script.js', apiPath: '/tide/event' },
  umami: { path: '/fern', src: `${upstream}/script.js` },
  posthog: { path: '/harbor', api_host: upstream },
  mixpanel: { path: '/heron', api_host: `${upstream}/mixpanel` },
  google: { path: '/lighthouse', id: 'G-XYZ' },
  matomo: { path: '/otter', url: `${upstream}/matomo` }
});
