/** The part of the event of SvelteKit that the proxy reads. Its type is in another module in SvelteKit 2 than in 3. */
interface ProxyEvent {
  request: Request;
  url: URL;
  getClientAddress: () => string;
}

export interface ProxyOptions {
  /** The names and defaults of `withPlausibleProxy` of `next-plausible`. */
  plausible?: {
    /** The address of the script of your site, from the settings of Plausible. */
    src: string;
    /** The path of the script on your site. Default: `/js/script.js` */
    scriptPath?: string;
    /** The path on your site that takes the events. Default: `/api/event` */
    apiPath?: string;
  };
  umami?: {
    /** The script is at `<path>/script.js`, and `path` is the `hostUrl` of `UmamiAnalytics`. */
    path: string;
    /** The address of the script. Default: that of Umami Cloud */
    src?: string;
  };
  posthog?: {
    /** The `api_host` of `PostHogProvider`. */
    path: string;
    /** The `api_host` without a proxy, such as `https://eu.i.posthog.com`. */
    api_host: string;
  };
  mixpanel?: {
    /** The `api_host` of `MixpanelProvider`. */
    path: string;
    /** The host for the region of the project, such as `https://api-eu.mixpanel.com`. */
    api_host: string;
  };
  /** The Google tag gateway, for Google Analytics, Google Tag Manager and Google Ads. */
  google?: {
    /** With a slash at the end, it is the `gaScriptUrl` of `GoogleAnalytics` or the `gtmScriptUrl` of `GoogleTagManager`. */
    path: string;
    /** The ID of the tag or container on the page, such as `G-XYZ` or `GTM-XYZ`. */
    id: string;
  };
  matomo?: {
    /** The `url` of `MatomoAnalytics`, with `jsTrackerFile="script.js"` and `phpTrackerFile="send"`. */
    path: string;
    /** The address of your Matomo, such as `https://matomo.example.com`. */
    url: string;
    /** A token with the permission "write". With it Matomo takes the address of the visitor from the proxy. */
    token_auth?: string;
  };
}

type Service = keyof ProxyOptions;
/** The service, the address there, and the token for reports to Matomo */
type Target = [Service, () => string, string?];

const REQUEST_HEADERS =
  /^(accept|accept-language|cache-control|content-encoding|content-type|dnt|if-modified-since|if-none-match|origin|pragma|referer|sec-ch-ua.*|sec-fetch-.*|sec-gpc|user-agent|x-umami-.*)$/;
const RESPONSE_HEADERS = [
  'cache-control',
  'content-type',
  'etag',
  'last-modified',
  'retry-after',
  'x-plausible-dropped'
];
/** From https://business.safety.google/adscookies, for Google Analytics, Google Ads and Google Tag Manager */
const GOOGLE_COOKIE = /^(_ga|_gid|_gat|FP(ID|LC|AU|GSID|GCL\w+)|(_ga|_gac|_gat|_gcl|_dc_gtm)_[^=]+)=/;
const ADDRESS = /^([\d.]+|[\da-f:]+)$/i;
const INTERNAL_ADDRESS =
  /^(10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.|^(::1$|f[cd]|fe[89ab])/i;

function checkPath(path: string): string {
  if (path === '/' || path.endsWith('/') || new URL(path, 'http://localhost').pathname !== path) {
    throw new Error(`svelte-third-parties: createProxy needs a path such as "/harbor", not "${path}"`);
  }
  return path;
}

function checkUrl(url?: string): string {
  if (!url || !/^https?:\/\/[^/]/.test(url)) {
    throw new Error(`svelte-third-parties: createProxy needs the whole address of a service, not "${url}"`);
  }
  return url;
}

/** Every tag has a host of its own. Google writes the path of the request into the script, so it stays in the address. */
function getGoogleUrl(id: string, path: string): string {
  if (!/^[a-z]+-[a-z\d]+$/i.test(id)) {
    throw new Error(`svelte-third-parties: createProxy needs the ID of a Google tag such as "G-XYZ", not "${id}"`);
  }
  return `https://${id.toLowerCase()}.fps.goog${path}`;
}

/** Load balancers write the port behind an address, and Node writes `::ffff:` before one of IPv4. */
const cleanAddress = (address: string) =>
  address
    .trim()
    .replace(/^\[(.*)\](:\d+)?$/, '$1')
    .replace(/^([\d.]+):\d+$/, '$1')
    .replace(/^::ffff:(?=[\d.]+$)/i, '');

/** Behind a server of the site, `getClientAddress` gives the address of that server. */
function getVisitor(event: ProxyEvent): string {
  let address = '';
  try {
    address = cleanAddress(event.getClientAddress());
  } catch {
    // The Node adapter throws when a request has no header with the name in `ADDRESS_HEADER`
  }
  const forwarded = event.request.headers.get('x-forwarded-for')?.split(',')[0];
  return forwarded && (!address || INTERNAL_ADDRESS.test(address)) ? cleanAddress(forwarded) : address;
}

/** Umami prefers the address that Cloudflare sees to `X-Forwarded-For`, and one in the report to both. */
function addVisitor(body: ArrayBuffer, visitor: string): ArrayBuffer | string {
  if (!ADDRESS.test(visitor)) return body;
  try {
    const report = JSON.parse(new TextDecoder().decode(body));
    report.payload.ip = visitor;
    return JSON.stringify(report);
  } catch {
    return body;
  }
}

/**
 * With a token Matomo believes these parameters, such as another address, date or place. They are all that its guide
 * and its source have. PHP changes names with other characters, for example `token.auth`, so none of these passes.
 */
const HARMLESS = /^(?!(token_auth|cip|cdt|cdo|country|region|city|lat|long)(\[|$))\w+(\[\w*\])*$/;

const isHarmless = (report: URLSearchParams) => [...report.keys()].every((name) => HARMLESS.test(name));

/** Adds the visitor and the token to the body of a report, but not when the visitor tries to use the token. */
function addToken(search: URLSearchParams, body: string, visitor: string, token: string): string | undefined {
  if (!isHarmless(search)) return undefined;
  // How Matomo itself tells several reports in one body from a form
  if (/["']requests["']/.test(body)) {
    try {
      const bulk = JSON.parse(body);
      const reports: URLSearchParams[] = bulk.requests.map(
        (request: string) => new URLSearchParams(request.replace(/^[^?]*\?/, ''))
      );
      if (bulk.token_auth || !reports.every(isHarmless)) return undefined;
      for (const report of reports) report.set('cip', visitor);
      return JSON.stringify({ ...bulk, requests: reports.map((report) => `?${report}`), token_auth: token });
    } catch {
      return undefined;
    }
  }
  const form = new URLSearchParams(body);
  if (!isHarmless(form)) return undefined;
  form.set('cip', visitor);
  form.set('token_auth', token);
  return form.toString();
}

/** The hosts are those that `posthog-js` itself uses for these values of `api_host`. */
function getPostHogUrl(apiHost: string, path: string): string {
  const host = checkUrl(apiHost).replace(/\/$/, '');
  const isFile = /^\/(static|array)\//.test(path);
  const [, region] = host.match(/^https:\/\/(us|eu|app)(?:\.i)?\.posthog\.com$/) ?? [];
  const cloud = region && `https://${region === 'app' ? 'us' : region}${isFile ? '-assets' : ''}.i.posthog.com`;
  return (cloud ?? host) + (isFile ? path.replace(/\/$/, '') : path);
}

/** Mixpanel wants the project token as a user without a password. A login of the site itself usually has one. */
function isProjectToken(authorization: string): boolean {
  try {
    return authorization.startsWith('Basic ') && /^[^:]+:$/.test(atob(authorization.slice(6)));
  } catch {
    return false;
  }
}

async function forward(event: ProxyEvent, service: Service, target: string, token?: string): Promise<Response> {
  const { request } = event;
  let { method } = request;
  if (!['GET', 'HEAD', 'POST'].includes(method)) {
    return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD, POST' } });
  }

  const url = new URL(target);
  url.search ||= event.url.search;

  // A list of what may pass, because hosts add headers with credentials, such as `x-vercel-oidc-token`
  const headers = new Headers([...request.headers].filter(([name]) => REQUEST_HEADERS.test(name)));
  const visitor = getVisitor(event);
  if (visitor) {
    headers.set('x-forwarded-for', visitor);
    if (service === 'plausible' && globalThis.navigator?.userAgent === 'Cloudflare-Workers') {
      headers.set('cf-connecting-ip', visitor);
    }
    if (service === 'mixpanel') headers.set('x-real-ip', visitor);
  }
  const authorization = request.headers.get('authorization') ?? '';
  if (
    service === 'mixpanel' &&
    /\/(flags|record|settings|first-time-events)\/?$/.test(target) &&
    isProjectToken(authorization)
  ) {
    headers.set('authorization', authorization);
  }

  if (service === 'google') {
    const cookies = request.headers.get('cookie')?.split(/; */) ?? [];
    const cookie = cookies.filter((pair) => GOOGLE_COOKIE.test(pair)).join('; ');
    if (cookie) headers.set('cookie', cookie);
    // For the consent of a region. Google does not take the place from `x-forwarded-for`, but Vercel and Cloudflare tell it.
    const country = request.headers.get('x-vercel-ip-country') ?? request.headers.get('cf-ipcountry');
    const region = request.headers.get('x-vercel-ip-country-region') ?? request.headers.get('cf-region-code');
    if (country) headers.set('x-forwarded-country', country);
    if (region) headers.set('x-forwarded-region', region);
  }

  // Outside of `try`, so that SvelteKit answers a body over its limit with 413
  let body: ArrayBuffer | string | undefined;
  if (method === 'POST') {
    body = await request.arrayBuffer();
    if (service === 'umami') body = addVisitor(body, visitor);
  }
  const report =
    token && ADDRESS.test(visitor)
      ? addToken(url.searchParams, new TextDecoder().decode(body as ArrayBuffer | undefined), visitor, token)
      : undefined;
  if (report) {
    // Always in the body, because servers write addresses into their logs
    method = 'POST';
    body = report;
    headers.set('content-type', 'application/x-www-form-urlencoded; charset=utf-8');
  }

  try {
    // Cloudflare does not know `redirect: 'error'`
    const init = { method, headers, body, redirect: 'manual', signal: AbortSignal.timeout(15_000) } as const;
    const response = await fetch(url, init);
    const location = response.headers.get('location');
    if (location) throw new Error(`It has moved to ${location}`);

    // Read to the end here, so that the time limit cannot cut off what a visitor with a slow connection receives
    const content = response.body && (await response.arrayBuffer());
    // Without `sandbox` a page of the service would run as a part of the site and could read its cookies
    const answer = new Headers({ 'content-security-policy': 'sandbox', 'x-content-type-options': 'nosniff' });
    for (const name of RESPONSE_HEADERS) {
      const value = response.headers.get(name);
      if (value) answer.set(name, value);
    }
    if (service === 'google') {
      for (const cookie of response.headers.getSetCookie()) {
        if (GOOGLE_COOKIE.test(cookie)) answer.append('set-cookie', cookie);
      }
    }
    if (report && [400, 401, 403].includes(response.status)) {
      console.error(
        `svelte-third-parties: Matomo has refused a report with the status ${response.status}. Its token_auth may be wrong, or lack the permission "write" for the site.`
      );
    }
    // When debugging is on in Matomo, its answer contains the token
    return new Response(report ? null : content, { status: response.status, headers: answer });
  } catch (error) {
    console.error(`svelte-third-parties: the proxy got no answer from ${url.host}`, error);
    return new Response('Bad Gateway', { status: 502 });
  }
}

/**
 * Creates a `handle` hook for SvelteKit that sends the requests for Plausible, Umami, PostHog, Mixpanel, Matomo and the
 * tags of Google through your domain.
 */
export function createProxy({ plausible, umami, posthog, mixpanel, google, matomo }: ProxyOptions) {
  // SvelteKit 3 runs the hooks during the build too, where the environment can lack the addresses of the services.
  // They are therefore read with the first request for them.
  const targets = new Map<string, Target>();

  if (plausible) {
    const { src, scriptPath = '/js/script.js', apiPath = '/api/event' } = plausible;
    targets.set(checkPath(scriptPath), ['plausible', () => checkUrl(src)]);
    targets.set(checkPath(apiPath), ['plausible', () => new URL('/api/event', checkUrl(src)).href]);
  }

  if (umami) {
    const path = checkPath(umami.path);
    // Not a default for `undefined`, because the reports for a server of your own would go to Umami Cloud then
    const src = 'src' in umami ? umami.src : 'https://cloud.umami.is/script.js';
    targets.set(`${path}/script.js`, ['umami', () => checkUrl(src)]);
    targets.set(`${path}/api/send`, [
      'umami',
      () => new URL('api/send', checkUrl(src)).href.replace('//cloud.umami.is/', '//gateway.umami.is/')
    ]);
  }

  const getMixpanelUrl = (path: string) => `${checkUrl(mixpanel?.api_host).replace(/\/$/, '')}/${path}`;
  if (mixpanel) {
    const path = checkPath(mixpanel.path);
    for (const route of ['track', 'engage', 'groups', 'record', 'flags', 'settings']) {
      targets.set(`${path}/${route}`, ['mixpanel', () => getMixpanelUrl(`${route}/`)]);
    }
    // Block lists know `/track/` on every domain
    targets.set(`${path}/events`, ['mixpanel', () => getMixpanelUrl('track/')]);
  }

  const getMatomoUrl = (file: string) => `${checkUrl(matomo?.url).replace(/\/$/, '')}/${file}`;
  if (matomo) {
    const path = checkPath(matomo.path);
    // Block lists know `matomo.js` and `matomo.php` on every domain
    targets.set(`${path}/script.js`, ['matomo', () => getMatomoUrl('matomo.js')]);
    const getTracker = () => {
      // Without it all visitors would look like one, so a variable that is missing must not pass for no token
      if ('token_auth' in matomo && !matomo.token_auth) {
        throw new Error(`svelte-third-parties: createProxy needs the token_auth of Matomo, not "${matomo.token_auth}"`);
      }
      return getMatomoUrl('matomo.php');
    };
    targets.set(`${path}/send`, ['matomo', getTracker, matomo.token_auth]);
    // The tracker takes `<path>/send` for the address of Matomo when it asks for the settings of heatmaps and recordings
    const heatmaps = 'plugins/HeatmapSessionRecording/configs.php';
    targets.set(`${path}/send/${heatmaps}`, ['matomo', () => getMatomoUrl(heatmaps)]);
  }

  const prefix = posthog && `${checkPath(posthog.path)}/`;
  const googlePath = google && checkPath(google.path);

  function getTarget(path: string): Target | undefined {
    // With `trailingSlash: 'always'` or a page for every address SvelteKit adds or removes a slash at the end
    const target = targets.get(path.replace(/\/$/, ''));
    if (target) return target;
    if (mixpanel && path.startsWith(`${mixpanel.path}/`)) {
      const flag = path.slice(mixpanel.path.length + 1).match(/^flags\/[\w-]+\/first-time-events(?=\/?$)/);
      if (flag) return ['mixpanel', () => getMixpanelUrl(flag[0])];
    }
    if (matomo && path.startsWith(`${matomo.path}/`)) {
      const container = path.slice(matomo.path.length + 1).match(/^js\/container_\w+\.js(?=\/?$)/);
      if (container) return ['matomo', () => getMatomoUrl(container[0])];
    }
    if (prefix && path.startsWith(prefix)) {
      return ['posthog', () => getPostHogUrl(posthog.api_host, path.slice(prefix.length - 1))];
    }
    if (googlePath && `${path}/`.startsWith(`${googlePath}/`)) {
      // SvelteKit may have added or removed the slash. Google has one after the path itself, and after the ID of Google Ads.
      const rest = path
        .slice(googlePath.length)
        .replace(/\/$/, '')
        .replace(/^$|\/\d+$/, '$&/');
      return ['google', () => getGoogleUrl(google.id, googlePath + rest)];
    }
    return undefined;
  }

  return async <Event extends ProxyEvent>({
    event,
    resolve
  }: {
    event: Event;
    resolve: (event: Event) => Response | Promise<Response>;
  }): Promise<Response> => {
    const target = getTarget(event.url.pathname);
    return target ? forward(event, target[0], target[1](), target[2]) : resolve(event);
  };
}
