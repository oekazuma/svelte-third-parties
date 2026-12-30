import type { RequestHandler } from '@sveltejs/kit';

// The parts of the scripts of Umami and Plausible that send something
const scripts: Record<string, string> = {
  '/upstream/script.js': `
    const { hostUrl, websiteId } = document.currentScript.dataset;
    const body = JSON.stringify({ type: 'event', payload: { website: websiteId } });
    const headers = { 'content-type': 'application/json' };
    fetch(hostUrl + '/api/send', { method: 'POST', headers, body });`,
  '/upstream/js/pa-madeup.js': `
    const { endpoint } = window.plausible.o;
    window.plausible = (name, options) =>
      fetch(endpoint, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ n: name }) });
    window.plausible('pageview');`
};

/** Stands in for the services behind the proxy. It gives back what has reached it, and tries to leave a cookie. */
export const answer: RequestHandler = async ({ request, url: { pathname } }) => {
  const headers = { 'set-cookie': 'service=1; Path=/', 'cache-control': 'max-age=60' };

  if (pathname.endsWith('.html')) {
    const page = '<title>closed</title><script>document.title = document.cookie</script>';
    return new Response(page, { headers: { ...headers, 'content-type': 'text/html' } });
  }

  if (pathname.endsWith('.js')) {
    // Compressed, as the real ones are
    const body = new Response(`{${scripts[pathname] ?? ''}}`).body?.pipeThrough(new CompressionStream('gzip'));
    return new Response(body, {
      headers: { ...headers, 'content-type': 'text/javascript', 'content-encoding': 'gzip' }
    });
  }

  const received = { path: pathname, body: await request.text(), headers: Object.fromEntries(request.headers) };
  return Response.json({ status: 1, featureFlags: { beta: true }, received }, { headers });
};
