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
  expect((await context.cookies()).map(({ name }) => name)).not.toContain('service');
  expect(errors).toEqual([]);
});

test('a page of a service cannot act as the site', async ({ context }) => {
  const page = await context.newPage();
  await page.goto('/upstream/page.html');
  await expect(page).toHaveTitle(/session=secret/);
  await page.goto('/harbor/page.html');
  await expect(page).toHaveTitle('closed');
});
