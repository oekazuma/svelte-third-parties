import { createProxy } from 'svelte-third-parties/proxy';

// The services are a route of this app, so that no test reaches the real ones
const upstream = 'http://localhost:4000/upstream';

export const handle = createProxy({
  plausible: { src: `${upstream}/js/pa-madeup.js`, scriptPath: '/tide/script.js', apiPath: '/tide/event' },
  umami: { path: '/fern', src: `${upstream}/script.js` },
  posthog: { path: '/harbor', api_host: upstream },
  mixpanel: { path: '/heron', api_host: `${upstream}/mixpanel` }
});
