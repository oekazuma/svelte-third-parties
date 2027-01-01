import type { Response } from '@playwright/test';
import { expect, test } from './fixtures';

// `src/hooks.server.ts` has the proxy. The services behind it are a route of the test app.
interface Received {
  path: string;
  body: string;
  headers: Record<string, string>;
}

const VISITOR = '198.51.100.9';

test.beforeEach(({ context }) =>
  context.addCookies([{ name: 'session', value: 'secret', url: 'http://localhost:4000' }])
);

test('the services get their reports through the site, but not its cookies', async ({ page, context }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  const reports: Promise<[string, Received]>[] = [];
  page.on('response', (response: Response) => {
    const { pathname } = new URL(response.url());
    if (response.request().method() !== 'POST') return;
    reports.push(response.json().then(({ received }) => [pathname, received]));
  });
  // As a server in front of the site does
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': VISITOR });
  await page.goto('/proxy');

  await expect(page.getByTestId('active')).toHaveText('beta');
  const get = async (path: string) => new Map(await Promise.all(reports)).get(path);
  for (const path of ['/tide/event', '/fern/api/send', '/harbor/flags/', '/harbor/e/']) {
    await expect.poll(() => get(path), path).toBeTruthy();
    const { headers } = (await get(path))!;
    expect(headers).not.toHaveProperty('cookie');
    expect(headers['x-forwarded-for']).toBe(VISITOR);
    expect(headers['user-agent']).toContain('Mozilla');
  }

  expect(await get('/tide/event')).toMatchObject({ path: '/api/event', body: '{"n":"pageview"}' });
  const { path, body } = (await get('/fern/api/send'))!;
  expect([path, JSON.parse(body)]).toEqual([
    '/upstream/api/send',
    { type: 'event', payload: { website: 'made-up', ip: VISITOR } }
  ]);
  expect((await get('/harbor/e/'))?.path).toBe('/upstream/e/');
  const cookies = (await context.cookies()).map(({ name }) => name);
  expect(cookies).not.toContain('service');
  expect(cookies).not.toContain('FPLC');
  expect(errors).toEqual([]);
});

test('a page of a service cannot act as the site', async ({ context }) => {
  const page = await context.newPage();
  await page.goto('/upstream/page.html');
  await expect(page).toHaveTitle(/session=secret/);
  await page.goto('/harbor/page.html');
  await expect(page).toHaveTitle('closed');
});

test('Mixpanel gets everything through the site, also what it sends on leaving', async ({ page, context }) => {
  const errors: Error[] = [];
  const hosts = new Set<string>();
  const received: Received[] = [];
  page.on('pageerror', (error) => errors.push(error));
  page.on('request', (request) => hosts.add(new URL(request.url()).hostname));
  page.on('response', async (response) => {
    // The browser keeps no answer to `sendBeacon`
    const answer = await response.json().catch(() => {});
    if (answer?.received) received.push(answer.received);
  });
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': VISITOR });
  await page.goto('/proxyMixpanel');

  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  const find = (path: string) => received.find((entry) => entry.path === `/upstream/mixpanel/${path}`);
  const TOKEN = `Basic ${btoa('made-up:')}`;

  await click('Color');
  await expect(page.getByTestId('color')).toHaveText('Blue');
  await click('Identify');
  // Until Mixpanel has the flags of this visitor, none of them waits for an event
  await expect.poll(() => received.filter(({ path }) => path.endsWith('/flags/')).length).toBe(2);
  await click('Buy');
  await expect.poll(() => find('flags/late/first-time-events')).toBeTruthy();
  await click('Late');
  await expect(page.getByTestId('late')).toHaveText('Late');
  await click('Record');
  // What is stopped at once has nothing to send
  await page.waitForTimeout(500);
  await click('End record');

  for (const path of ['track/', 'engage/', 'groups/', 'flags/', 'record/']) {
    await expect.poll(() => find(path), path).toBeTruthy();
    const { headers } = find(path)!;
    expect(headers, path).not.toHaveProperty('cookie');
    expect(headers, path).toMatchObject({ 'x-forwarded-for': VISITOR, 'x-real-ip': VISITOR });
    expect(headers.authorization, path).toBe(/^(flags|record)/.test(path) ? TOKEN : undefined);
  }
  // Mixpanel can divide what it knows about a visitor among several requests
  const sent = (path: string) =>
    received
      .filter((entry) => entry.path === `/upstream/mixpanel/${path}`)
      .flatMap(({ body }) => JSON.parse(atob(new URLSearchParams(body).get('data')!)) as object[]);
  await expect
    .poll(() => sent('engage/'))
    .toContainEqual(expect.objectContaining({ $set: expect.objectContaining({ size: 'L' }) }));
  expect(sent('groups/')).toContainEqual(expect.objectContaining({ $set: { seats: 5 }, $group_id: 'acme' }));

  // SvelteKit takes the text of `sendBeacon` for a form, and checks where it comes from
  const beacon = page.waitForResponse((response) => {
    const type = response.request().headers()['content-type'];
    return response.url().includes('/heron/events?') && !!type?.startsWith('text/plain');
  });
  await click('Leave');
  expect((await beacon).status()).toBe(200);

  expect([...hosts]).toEqual(['localhost']);
  expect((await context.cookies()).map(({ name }) => name)).not.toContain('service');
  expect(errors).toEqual([]);
});

test('the tag of Google loads and reports through the site, with the cookies of Google alone', async ({
  page,
  context
}) => {
  const hosts = new Set<string>();
  const received: Received[] = [];
  page.on('request', (request) => hosts.add(new URL(request.url()).hostname));
  page.on('response', async (response) => {
    if (response.request().method() === 'POST') received.push((await response.json()).received);
  });
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': VISITOR, 'x-vercel-ip-country': 'JP' });
  await page.goto('/proxyGoogle');

  await page.getByRole('button', { name: 'Buy' }).click();
  await expect.poll(() => received.length).toBe(1);
  expect(received[0]).toMatchObject({
    path: '/upstream/google/g-xyz.fps.goog/lighthouse/ga/g/c',
    body: 'en=Buy',
    headers: { 'x-forwarded-for': VISITOR, 'x-forwarded-country': 'JP' }
  });
  expect(received[0].headers.cookie.split('; ').sort()).toEqual(['FPLC=1', '_ga=GA1.1.1']);
  expect((await context.cookies()).map(({ name }) => name).sort()).toEqual(['FPLC', '_ga', 'session']);
  expect([...hosts]).toEqual(['localhost']);
});

test('Matomo and its container load and report through the site', async ({ page, context }) => {
  const hosts = new Set<string>();
  const received: Received[] = [];
  page.on('request', (request) => hosts.add(new URL(request.url()).hostname));
  page.on('response', async (response) => {
    if (response.request().method() === 'POST') received.push((await response.json()).received);
  });
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': VISITOR });
  await page.goto('/proxyMatomo');
  await page.getByRole('button', { name: 'Buy' }).click();

  const commands = () => received.map(({ body }) => new URLSearchParams(body).get('command')).sort();
  await expect.poll(commands).toEqual(['container', 'trackEvent,Shop,Buy,Shoes,3', 'trackPageView']);
  for (const { path, headers } of received) {
    expect(path).toBe('/upstream/matomo/matomo.php');
    expect(headers['x-forwarded-for']).toBe(VISITOR);
    expect(headers).not.toHaveProperty('cookie');
  }
  expect([...hosts]).toEqual(['localhost']);
  expect((await context.cookies()).map(({ name }) => name)).not.toContain('service');
});
