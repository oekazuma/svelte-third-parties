import { afterEach, beforeEach, expect, test, vi } from 'vite-plus/test';
import { createProxy, type ProxyOptions } from '#lib/proxy/index.ts';

const HARBOR: ProxyOptions = { posthog: { path: '/harbor', api_host: 'https://eu.i.posthog.com' } };
const HERON: ProxyOptions = { mixpanel: { path: '/heron', api_host: 'https://api-eu.mixpanel.com' } };
const FERN: ProxyOptions = { umami: { path: '/fern' } };
const LIGHTHOUSE: ProxyOptions = { google: { path: '/lighthouse', id: 'G-XYZ' } };
const OTTER: ProxyOptions = { matomo: { path: '/otter', url: 'https://matomo.example.com' } };
const TIDE: ProxyOptions = {
  plausible: { src: 'https://plausible.io/js/pa-madeup.js', scriptPath: '/tide/script.js', apiPath: '/tide/event' }
};

let answer: () => Response | Promise<Response>;
const fetched = vi.fn((_url: URL, _init: RequestInit) => Promise.resolve(answer()));
beforeEach(() => {
  answer = () => new Response('ok');
  fetched.mockClear();
  vi.stubGlobal('fetch', fetched);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Calls the hook as SvelteKit does. An answer of `page` means that the proxy has left the request to the site. */
async function ask(
  options: ProxyOptions,
  path: string,
  init: RequestInit = {},
  getClientAddress = () => '203.0.113.7'
) {
  const request = new Request(`https://shop.example.com${path}`, init);
  const event = { request, url: new URL(request.url), getClientAddress };
  const response = await createProxy(options)({ event, resolve: () => new Response('page') });
  const [url, sent] = fetched.mock.lastCall ?? [];
  return { response, url: url && String(url), sent, headers: Object.fromEntries(new Headers(sent?.headers)) };
}

const post = (body: string, headers = {}): RequestInit => ({ method: 'POST', body, headers });

test.each([
  [TIDE, '/tide/script.js', 'https://plausible.io/js/pa-madeup.js'],
  [TIDE, '/tide/event', 'https://plausible.io/api/event'],
  [{ plausible: { src: 'https://stats.example.com/js/x.js' } }, '/js/script.js', 'https://stats.example.com/js/x.js'],
  [{ plausible: { src: 'https://stats.example.com/js/x.js' } }, '/api/event', 'https://stats.example.com/api/event'],
  [FERN, '/fern/script.js', 'https://cloud.umami.is/script.js'],
  [FERN, '/fern/api/send', 'https://gateway.umami.is/api/send'],
  [{ umami: { path: '/fern', src: 'http://10.0.0.5/umami/x.js' } }, '/fern/script.js', 'http://10.0.0.5/umami/x.js'],
  [{ umami: { path: '/fern', src: 'http://10.0.0.5/umami/x.js' } }, '/fern/api/send', 'http://10.0.0.5/umami/api/send'],
  [HARBOR, '/harbor/flags/?v=4', 'https://eu.i.posthog.com/flags/?v=4'],
  [HARBOR, '/harbor/static/1.2.3/surveys.js', 'https://eu-assets.i.posthog.com/static/1.2.3/surveys.js'],
  [HARBOR, '/harbor/array/phc_x/config', 'https://eu-assets.i.posthog.com/array/phc_x/config'],
  [{ posthog: { path: '/a/b', api_host: 'https://app.posthog.com/' } }, '/a/b/e/', 'https://us.i.posthog.com/e/'],
  [
    { posthog: { path: '/a', api_host: 'https://us.posthog.com' } },
    '/a/static/x.js',
    'https://us-assets.i.posthog.com/static/x.js'
  ],
  [
    { posthog: { path: '/a', api_host: 'https://own.example.com/ph/' } },
    '/a/static/x.js',
    'https://own.example.com/ph/static/x.js'
  ],
  [HERON, '/heron/events?verbose=1', 'https://api-eu.mixpanel.com/track/?verbose=1'],
  [HERON, '/heron/track/?verbose=1', 'https://api-eu.mixpanel.com/track/?verbose=1'],
  [HERON, '/heron/engage', 'https://api-eu.mixpanel.com/engage/'],
  [HERON, '/heron/groups', 'https://api-eu.mixpanel.com/groups/'],
  [HERON, '/heron/record?seq=0', 'https://api-eu.mixpanel.com/record/?seq=0'],
  [HERON, '/heron/settings', 'https://api-eu.mixpanel.com/settings/'],
  [HERON, '/heron/flags?token=x', 'https://api-eu.mixpanel.com/flags/?token=x'],
  [HERON, '/heron/flags/a-1/first-time-events', 'https://api-eu.mixpanel.com/flags/a-1/first-time-events'],
  [{ mixpanel: { path: '/a/b', api_host: 'http://10.0.0.5/mp/' } }, '/a/b/events', 'http://10.0.0.5/mp/track/'],
  [LIGHTHOUSE, '/lighthouse/?id=G-XYZ', 'https://g-xyz.fps.goog/lighthouse/?id=G-XYZ'],
  [LIGHTHOUSE, '/lighthouse/ga/g/c?v=2', 'https://g-xyz.fps.goog/lighthouse/ga/g/c?v=2'],
  [LIGHTHOUSE, '/lighthouse/gtd?id=AW-1', 'https://g-xyz.fps.goog/lighthouse/gtd?id=AW-1'],
  [{ google: { path: '/a/b', id: 'GTM-XYZ' } }, '/a/b/', 'https://gtm-xyz.fps.goog/a/b/'],
  [OTTER, '/otter/script.js', 'https://matomo.example.com/matomo.js'],
  [OTTER, '/otter/send?idsite=1&rec=1', 'https://matomo.example.com/matomo.php?idsite=1&rec=1'],
  [OTTER, '/otter/js/container_aB1_preview.js', 'https://matomo.example.com/js/container_aB1_preview.js'],
  [
    OTTER,
    '/otter/send/plugins/HeatmapSessionRecording/configs.php?idsite=1',
    'https://matomo.example.com/plugins/HeatmapSessionRecording/configs.php?idsite=1'
  ],
  [{ matomo: { path: '/a/b', url: 'http://10.0.0.5/stats/' } }, '/a/b/send', 'http://10.0.0.5/stats/matomo.php'],
  [{ matomo: { path: '/a', url: 'http://10.0.0.5/x/' } }, '/a/js/container_b.js', 'http://10.0.0.5/x/js/container_b.js']
] satisfies [ProxyOptions, string, string][])('%o sends %s to %s', async (options, path, target) => {
  const { response, url } = await ask(options, path);
  expect(url).toBe(target);
  expect(await response.text()).toBe('ok');
});

test.each([
  '/',
  '/tide',
  '/tide/other.js',
  '/fern/login',
  '/fern',
  '/harbor',
  '/harbor-tour/e/',
  '/lighthouse-tour/',
  '/js/script.js',
  '/heron',
  '/heron/',
  '/heron/import',
  '/heron/events/x',
  '/heron/record/a/first-time-events',
  '/heron/flags/a/b',
  '/heron/flags/..%2f..%2fimport/first-time-events',
  '/x/heron/flags/a/first-time-events',
  '/otter',
  '/otter/',
  '/otter/index.php',
  '/otter/matomo.php',
  '/otter/js/tracker.php',
  '/otter/js/container_a.js.map',
  '/otter/js/container_..%2f..%2findex.js',
  '/otter/send/plugins/HeatmapSessionRecording/plugin.json',
  '/x/otter/js/container_a.js'
])('leaves %s to the site', async (path) => {
  const { response } = await ask({ ...TIDE, ...FERN, ...HARBOR, ...HERON, ...LIGHTHOUSE, ...OTTER }, path);
  expect(await response.text()).toBe('page');
  expect(fetched).not.toHaveBeenCalled();
});

test.each([
  ['/tide/script.js/', 'https://plausible.io/js/pa-madeup.js'],
  ['/fern/api/send/', 'https://gateway.umami.is/api/send'],
  ['/harbor/static/x.js/', 'https://eu-assets.i.posthog.com/static/x.js'],
  ['/harbor/e', 'https://eu.i.posthog.com/e'],
  ['/heron/events/', 'https://api-eu.mixpanel.com/track/'],
  ['/heron/flags/a/first-time-events/', 'https://api-eu.mixpanel.com/flags/a/first-time-events'],
  ['/otter/send/', 'https://matomo.example.com/matomo.php'],
  ['/otter/js/container_a.js/', 'https://matomo.example.com/js/container_a.js'],
  ['/lighthouse?id=G-XYZ', 'https://g-xyz.fps.goog/lighthouse/?id=G-XYZ'],
  ['/lighthouse/ga/g/c/?v=2', 'https://g-xyz.fps.goog/lighthouse/ga/g/c?v=2'],
  ['/lighthouse/as/p/c/123/?v=2', 'https://g-xyz.fps.goog/lighthouse/as/p/c/123/?v=2'],
  ['/lighthouse/as/p/c/123?v=2', 'https://g-xyz.fps.goog/lighthouse/as/p/c/123/?v=2']
])('knows %s, as SvelteKit rewrites addresses with or without a slash at the end', async (path, target) => {
  expect((await ask({ ...TIDE, ...FERN, ...HARBOR, ...HERON, ...LIGHTHOUSE, ...OTTER }, path)).url).toBe(target);
});

test('lets the path of a service be below that of Mixpanel', async () => {
  const { mixpanel, posthog } = { ...HERON, ...HARBOR };
  const { url } = await ask({ mixpanel, posthog: { ...posthog!, path: '/heron/harbor' } }, '/heron/harbor/e/');
  expect(url).toBe('https://eu.i.posthog.com/e/');
});

test.each([
  '//evil.example/x',
  '/\\evil.example/x',
  '/@evil.example/',
  '/%2F%2Fevil.example',
  '/https://evil.example/',
  '/..%2f..%2fx'
])('does not leave the host of PostHog or Google for %s', async (rest) => {
  const { url } = await ask(HARBOR, `/harbor${rest}`);
  expect(new URL(url!).host).toBe('eu.i.posthog.com');
  expect(new URL((await ask(LIGHTHOUSE, `/lighthouse${rest}`)).url!).host).toBe('g-xyz.fps.goog');
});

test('passes on what the service needs, and no cookie or credential of the site', async () => {
  const { headers, sent } = await ask(
    HARBOR,
    '/harbor/e/',
    post('{}', {
      accept: '*/*',
      'accept-language': 'ja',
      authorization: 'Bearer site',
      'cf-access-jwt-assertion': 'secret',
      'content-type': 'text/plain',
      cookie: 'session=secret',
      dnt: '1',
      'sec-ch-ua-platform': '"macOS"',
      'user-agent': 'Browser',
      'x-csrf-token': 'secret',
      'x-real-ip': '192.0.2.1',
      'x-umami-cache': 'token',
      'x-vercel-oidc-token': 'secret'
    })
  );
  expect(headers).toEqual({
    accept: '*/*',
    'accept-language': 'ja',
    'content-type': 'text/plain',
    dnt: '1',
    'sec-ch-ua-platform': '"macOS"',
    'user-agent': 'Browser',
    'x-forwarded-for': '203.0.113.7',
    'x-umami-cache': 'token'
  });
  expect(sent).toMatchObject({ method: 'POST', redirect: 'manual' });
  expect(new TextDecoder().decode(sent!.body as ArrayBuffer)).toBe('{}');
});

const TOKEN = `Basic ${btoa('project-token:')}`;
test.each([
  ['/heron/flags', TOKEN, TOKEN],
  ['/heron/flags/a/first-time-events', TOKEN, TOKEN],
  ['/heron/record', TOKEN, TOKEN],
  ['/heron/settings', TOKEN, TOKEN],
  ['/heron/events', TOKEN, undefined],
  ['/heron/engage', TOKEN, undefined],
  ['/harbor/flags/', TOKEN, undefined],
  ['/heron/flags', `Basic ${btoa('staff:secret')}`, undefined],
  ['/heron/flags', `Basic ${btoa('staff:secret:')}`, undefined],
  ['/heron/flags', 'Basic %%%', undefined],
  ['/heron/flags', 'Basic a', undefined],
  ['/heron/flags', 'Bearer c2l0ZTo=', undefined],
  ['/heron/flags', undefined, undefined]
])('to %s with the credential %s it passes on %s', async (path, authorization, expected) => {
  const init = authorization ? { headers: { authorization } } : {};
  const { headers, response } = await ask({ ...HARBOR, ...HERON }, path, init);
  expect(headers.authorization).toBe(expected);
  expect(response.status).toBe(200);
});

test('does not take a part of the host for the path of Mixpanel', async () => {
  const mixpanel = { path: '/heron', api_host: 'https://own.example.com/flags/' };
  const { headers, url } = await ask({ mixpanel }, '/heron/events', { headers: { authorization: TOKEN } });
  expect(url).toBe('https://own.example.com/flags/track/');
  expect(headers).not.toHaveProperty('authorization');
});

test('gives the browser no cookie of the service, and keeps its pages away from the site', async () => {
  answer = () =>
    new Response('<script></script>', {
      status: 404,
      headers: {
        'cache-control': 'public, max-age=60',
        'content-encoding': 'gzip',
        'content-security-policy': "default-src 'none'",
        'content-type': 'text/html',
        etag: '"1"',
        'retry-after': '30',
        'set-cookie': 'a=b',
        'strict-transport-security': 'max-age=1',
        'x-plausible-dropped': '1'
      }
    });
  const { response } = await ask(HARBOR, '/harbor/');
  expect(response.status).toBe(404);
  expect(Object.fromEntries(response.headers)).toEqual({
    'cache-control': 'public, max-age=60',
    'content-security-policy': 'sandbox',
    'content-type': 'text/html',
    etag: '"1"',
    'retry-after': '30',
    'x-content-type-options': 'nosniff',
    'x-plausible-dropped': '1'
  });
});

test('exchanges with Google only the cookies of its tags', async () => {
  const theirs =
    '_ga=GA1.1.1; _ga_XYZ=GS2.1; _gid=1; _gat_x=1; _gac_gb_1=1; _gcl_au=1.1; _dc_gtm_x=1; FPID=1; FPGCLAW=1';
  const cookie = `session=secret; ${theirs}; _gallery=1; _gaol=1; FPX=1; my_ga=1; empty; =_ga=1`;
  answer = () => {
    const headers = new Headers({ 'content-type': 'text/plain' });
    for (const value of ['FPLC=a%3D=; Path=/; Secure; HttpOnly', 'session=_ga=1; Path=/', '_gcl_au=2.2; Path=/']) {
      headers.append('set-cookie', value);
    }
    return new Response('', { headers });
  };
  const { headers, response } = await ask(LIGHTHOUSE, '/lighthouse/ga/g/c', post('en=Buy', { cookie }));
  expect(headers.cookie).toBe(theirs);
  expect(response.headers.getSetCookie()).toEqual(['FPLC=a%3D=; Path=/; Secure; HttpOnly', '_gcl_au=2.2; Path=/']);

  expect((await ask(LIGHTHOUSE, '/lighthouse/', { headers: { cookie: 'session=1' } })).headers).not.toHaveProperty(
    'cookie'
  );
  const other = await ask(HARBOR, '/harbor/e/', post('{}', { cookie }));
  expect(other.headers).not.toHaveProperty('cookie');
  expect(other.response.headers.getSetCookie()).toEqual([]);
});

test.each([
  [{ 'x-vercel-ip-country': 'US', 'x-vercel-ip-country-region': 'CA' }, 'US', 'CA'],
  [{ 'cf-ipcountry': 'JP', 'cf-region-code': '13' }, 'JP', '13'],
  [{ 'cf-ipcountry': 'DE' }, 'DE', undefined],
  [{}, undefined, undefined]
])('from the headers %o it tells Google the country %s and the region %s', async (host, country, region) => {
  const { headers } = await ask(LIGHTHOUSE, '/lighthouse/', { headers: host as Record<string, string> });
  expect(headers['x-forwarded-country']).toBe(country);
  expect(headers['x-forwarded-region']).toBe(region);
  expect((await ask(HARBOR, '/harbor/e/', { headers: host as Record<string, string> })).headers).not.toHaveProperty(
    'x-forwarded-country'
  );
});

test('an answer without a body stays one', async () => {
  answer = () => new Response(null, { status: 304 });
  const { response, headers } = await ask(FERN, '/fern/script.js', { headers: { 'if-none-match': '"1"' } });
  expect(headers['if-none-match']).toBe('"1"');
  expect(response.status).toBe(304);
});

const throws = () => {
  throw new Error('Address header is absent');
};
test.each([
  ['192.0.2.1', undefined, '192.0.2.1'],
  // The visitor can write this header, so it counts only behind a server of the site
  ['192.0.2.1', '198.51.100.9', '192.0.2.1'],
  ['127.0.0.1', '198.51.100.9, 10.0.0.1', '198.51.100.9'],
  ['::1', '198.51.100.9', '198.51.100.9'],
  ['::ffff:10.1.2.3', '198.51.100.9', '198.51.100.9'],
  ['172.20.0.1', '[2001:db8::1]:4711', '2001:db8::1'],
  ['100.64.0.1', '198.51.100.9:4711', '198.51.100.9'],
  ['fd00::1', '2001:db8::1', '2001:db8::1'],
  ['172.32.0.1', '198.51.100.9', '172.32.0.1'],
  ['::ffff:192.0.2.1', undefined, '192.0.2.1'],
  ['127.0.0.1', undefined, '127.0.0.1'],
  [undefined, '198.51.100.9', '198.51.100.9'],
  [undefined, undefined, undefined]
])('from %s and the header %s, the visitor is %s', async (address, forwarded, visitor) => {
  const init = forwarded ? { headers: { 'x-forwarded-for': forwarded } } : {};
  const { headers } = await ask(TIDE, '/tide/event', init, address ? () => address : throws);
  expect(headers['x-forwarded-for']).toBe(visitor);
});

test('tells Umami the visitor in the report, because it prefers the address that Cloudflare sees', async () => {
  const report = { type: 'event', payload: { website: 'x', title: '日本', ip: '1.1.1.1' } };
  const { sent } = await ask(FERN, '/fern/api/send', post(JSON.stringify(report)));
  expect(JSON.parse(sent!.body as string)).toEqual({
    type: 'event',
    payload: { ...report.payload, ip: '203.0.113.7' }
  });

  // Umami refuses a report with something else in this place
  const unknown = await ask(
    FERN,
    '/fern/api/send',
    post(JSON.stringify({ payload: { website: 'x' } })),
    () => 'unknown'
  );
  expect(new TextDecoder().decode(unknown.sent!.body as ArrayBuffer)).toBe('{"payload":{"website":"x"}}');

  const broken = await ask(FERN, '/fern/api/send', post('{'));
  expect(new TextDecoder().decode(broken.sent!.body as ArrayBuffer)).toBe('{');
});

test('tells Mixpanel the visitor as its own proxy does', async () => {
  const headers = { 'x-forwarded-for': '203.0.113.7', 'x-real-ip': '203.0.113.7' };
  expect((await ask(HERON, '/heron/events', post('data=e30='))).headers).toMatchObject(headers);
  expect((await ask(HERON, '/heron/events', post('data=e30='), throws)).headers).not.toHaveProperty('x-real-ip');
});

test('tells Plausible the visitor as its documentation asks for on Cloudflare', async () => {
  expect((await ask(TIDE, '/tide/event')).headers).not.toHaveProperty('cf-connecting-ip');
  vi.stubGlobal('navigator', { userAgent: 'Cloudflare-Workers' });
  expect((await ask(TIDE, '/tide/event')).headers).toHaveProperty('cf-connecting-ip', '203.0.113.7');
  expect((await ask(HARBOR, '/harbor/e/')).headers).not.toHaveProperty('cf-connecting-ip');
});

const SECRET = 'f'.repeat(32);
const RIVER: ProxyOptions = { matomo: { ...OTTER.matomo!, token_auth: SECRET } };
const FORM = 'application/x-www-form-urlencoded; charset=utf-8';

test('tells Matomo the visitor with the token, whatever way a report takes', async () => {
  const added = { cip: '203.0.113.7', token_auth: SECRET };
  const query = '?idsite=1&rec=1&dimension1=a&hsr_ev[0][ty]=2';
  const read = (body: unknown) => Object.fromEntries(new URLSearchParams(body as string));

  // `matomo.js` sends a report in the address, with an empty body and no type
  const beacon = await ask(RIVER, `/otter/send${query}`, { method: 'POST' });
  expect(beacon.url).toBe(`https://matomo.example.com/matomo.php${query}`);
  expect(read(beacon.sent!.body)).toEqual(added);
  expect(beacon.headers).toMatchObject({ 'content-type': FORM, 'x-forwarded-for': '203.0.113.7' });

  // The token must not be in an address, which servers write into their logs
  const image = await ask(RIVER, `/otter/send${query}`);
  expect(image.url).toBe(`https://matomo.example.com/matomo.php${query}`);
  expect(image.sent!.method).toBe('POST');
  expect(read(image.sent!.body)).toEqual(added);

  const form = await ask(RIVER, '/otter/send', post('idsite=1&action_name=%E6%97%A5+x', { 'content-type': FORM }));
  expect(read(form.sent!.body)).toEqual({ idsite: '1', action_name: '日 x', ...added });

  const requests = ['?idsite=1&action_name=a%26b', 'https://x.example/?idsite=1&url=https%3A%2F%2Fa.example%2F%3Fq'];
  const bulk = await ask(RIVER, '/otter/send', post(JSON.stringify({ requests, send_image: 0 })));
  const sent = JSON.parse(bulk.sent!.body as string);
  expect(sent).toMatchObject({ send_image: 0, token_auth: SECRET });
  expect(sent.requests.map((request: string) => [request[0], read(request)])).toEqual([
    ['?', { idsite: '1', action_name: 'a&b', cip: added.cip }],
    ['?', { idsite: '1', url: 'https://a.example/?q', cip: added.cip }]
  ]);

  for (const path of [
    '/otter/script.js',
    '/otter/js/container_a.js',
    '/otter/send/plugins/HeatmapSessionRecording/configs.php'
  ])
    expect((await ask(RIVER, path)).sent, path).toMatchObject({ method: 'GET', body: undefined });
  expect((await ask(OTTER, `/otter/send${query}`, { method: 'POST' })).headers).not.toHaveProperty('content-type');
});

// With the token Matomo believes them. PHP reads `token.auth` and ` cip` as names without these characters.
test.each([
  'token_auth',
  'cip',
  'cdt',
  'cdo',
  'country',
  'region',
  'city',
  'lat',
  'long',
  'cip[]',
  'cdt[a]',
  'token.auth',
  'token[auth',
  ' cip',
  'cip\0',
  'c\u0130p'
])('does not lend the token of Matomo to a report with the parameter %j', async (name) => {
  const forged = new URLSearchParams({ idsite: '1', [name]: 'x' }).toString();
  const bodyOf = (sent?: RequestInit) => new TextDecoder().decode(sent!.body as ArrayBuffer);

  const address = await ask(RIVER, `/otter/send?${forged}`, post('a=1'));
  expect([address.sent!.method, bodyOf(address.sent)]).toEqual(['POST', 'a=1']);
  const image = await ask(RIVER, `/otter/send?${forged}`);
  expect(image.sent).toMatchObject({ method: 'GET', body: undefined });
  const form = await ask(RIVER, '/otter/send', post(forged, { 'content-type': FORM }));
  expect(bodyOf(form.sent)).toBe(forged);
  const text = JSON.stringify({ requests: ['?idsite=1', `?${forged}`] });
  expect(bodyOf((await ask(RIVER, '/otter/send', post(text))).sent)).toBe(text);
});

test.each([
  '{"requests":["?idsite=1"],"token_auth":"x"}',
  '{"requests":[{"idsite":"1","cip":"1.1.1.1"}]}',
  '{"requests":{"0":"?idsite=1&cip=1.1.1.1"}}',
  '{"requests":[',
  `{'requests':['?idsite=1&cip=1.1.1.1']}`
])('does not lend the token of Matomo to %s', async (text) => {
  const { sent } = await ask(RIVER, '/otter/send', post(text));
  expect(new TextDecoder().decode(sent!.body as ArrayBuffer)).toBe(text);
});

test('sends a report to Matomo as it is when the visitor has no address', async () => {
  for (const address of [throws, () => 'unknown']) {
    const { sent, url } = await ask(RIVER, '/otter/send?idsite=1', {}, address);
    expect(url).toBe('https://matomo.example.com/matomo.php?idsite=1');
    expect(sent).toMatchObject({ method: 'GET', body: undefined });
  }
});

test('keeps what Matomo answers to a report with the token, which can contain it', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const text = `Debug enabled - token_auth = ${SECRET}`;
  answer = () => new Response(text);
  const { response } = await ask(RIVER, '/otter/send?idsite=1&debug=1', { method: 'POST' });
  expect([response.status, await response.text()]).toEqual([200, '']);
  expect(await (await ask(RIVER, '/otter/script.js')).response.text()).toBe(text);
  expect(await (await ask(OTTER, '/otter/send')).response.text()).toBe(text);
  expect(error).not.toHaveBeenCalled();

  answer = () => new Response(text, { status: 400 });
  const refused = await ask(RIVER, '/otter/send?idsite=1', { method: 'POST' });
  expect([refused.response.status, await refused.response.text()]).toEqual([400, '']);
  expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/Matomo.*400.*token_auth/));
  expect(String(error.mock.lastCall)).not.toContain(SECRET);
  // Without the token it says nothing about it
  await ask(RIVER, '/otter/send?idsite=1&cip=1.1.1.1', { method: 'POST' });
  expect(error).toHaveBeenCalledOnce();
});

test.each([undefined, ''])('refuses the token %j of Matomo at the first report', async (token_auth) => {
  const options = { matomo: { ...OTTER.matomo!, token_auth } };
  expect((await ask(options, '/otter/script.js')).response.status).toBe(200);
  await expect(ask(options, '/otter/send')).rejects.toThrow(/token_auth/);
});

test('answers with 502 and tells why, when the service does not answer or has moved', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  answer = () => Promise.reject(new TypeError('fetch failed'));
  const { response } = await ask(FERN, '/fern/script.js');
  expect([response.status, await response.text()]).toEqual([502, 'Bad Gateway']);
  expect(error).toHaveBeenLastCalledWith(expect.stringContaining('cloud.umami.is'), expect.any(TypeError));

  answer = () => new Response(new ReadableStream({ pull: (controller) => controller.error(new Error('cut off')) }));
  expect((await ask(FERN, '/fern/script.js')).response.status).toBe(502);

  answer = () => new Response(null, { status: 301, headers: { location: 'https://new.example.com/' } });
  const moved = await ask(FERN, '/fern/script.js');
  expect([moved.response.status, moved.response.headers.get('location')]).toEqual([502, null]);
  expect(String(error.mock.lastCall)).toContain('https://new.example.com/');
});

test('leaves a body that the host refuses to the host', async () => {
  const request = new Request('https://shop.example.com/harbor/s/', post('x'));
  const refused = Object.assign(new Error('too large'), { status: 413 });
  vi.spyOn(request, 'arrayBuffer').mockRejectedValue(refused);
  const event = { request, url: new URL(request.url), getClientAddress: () => '203.0.113.7' };
  await expect(createProxy(HARBOR)({ event, resolve: () => new Response('page') })).rejects.toBe(refused);
  expect(fetched).not.toHaveBeenCalled();
});

test('allows no other methods', async () => {
  const { response } = await ask(HARBOR, '/harbor/e/', { method: 'DELETE' });
  expect(response.status).toBe(405);
  expect(response.headers.get('allow')).toBe('GET, HEAD, POST');
  expect(fetched).not.toHaveBeenCalled();
});

test.each(['harbor', '/', '/harbor/', '//harbor', '/harbor?x', '/a/../b', 'https://x.example/harbor', '/日本', ''])(
  'refuses the path %s when the server starts',
  (path) => {
    expect(() => createProxy({ umami: { path } })).toThrow(/createProxy/);
    expect(() => createProxy({ posthog: { path, api_host: 'https://eu.i.posthog.com' } })).toThrow(/createProxy/);
    expect(() => createProxy({ mixpanel: { path, api_host: 'https://api.mixpanel.com' } })).toThrow(/createProxy/);
    expect(() => createProxy({ google: { path, id: 'G-XYZ' } })).toThrow(/createProxy/);
    expect(() => createProxy({ matomo: { path, url: 'https://matomo.example.com' } })).toThrow(/createProxy/);
    expect(() => createProxy({ plausible: { src: 'https://plausible.io/js/x.js', apiPath: path } })).toThrow(
      /createProxy/
    );
  }
);

// Not when the server starts: SvelteKit 3 runs the hooks during the build too, where the environment can lack them
test.each([undefined, '', '/js/script.js', 'plausible.io/js/x.js', 'javascript:alert(1)'])(
  'refuses the address %s of a service at the first request for it',
  async (src) => {
    const plausible = { src: src!, scriptPath: '/tide/script.js', apiPath: '/tide/event' };
    const options = {
      plausible,
      umami: { path: '/fern', src },
      posthog: { path: '/harbor', api_host: src! },
      mixpanel: { path: '/heron', api_host: src! },
      google: { path: '/lighthouse', id: src! },
      matomo: { path: '/otter', url: src! }
    };
    const paths = [
      '/tide/script.js',
      '/tide/event',
      '/fern/script.js',
      '/fern/api/send',
      '/harbor/e/',
      '/heron/events',
      '/lighthouse/',
      '/otter/script.js',
      '/otter/send',
      '/otter/js/container_a.js'
    ];
    for (const path of paths) await expect(ask(options, path), path).rejects.toThrow(/createProxy/);
    expect(fetched).not.toHaveBeenCalled();
    expect(await (await ask(options, '/')).response.text()).toBe('page');
  }
);
