import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Behaves as the real one was measured to do. It never replaces a `window.umami` that is there already. */
const script = `(() => {
  const { dataset, src } = document.currentScript;
  window.reports = [];
  const page = () => ({ website: dataset.websiteId, url: location.pathname });
  const send = async (type, payload) => {
    const beforeSend = window[dataset.beforeSend];
    const changed = typeof beforeSend === 'function' ? await beforeSend(type, payload) : payload;
    if (changed) window.reports.push([type, changed]);
  };
  window.umami ??= {
    track: (name, data) => send('event', typeof name === 'function' ? name(page()) : { ...page(), name, data }),
    identify: (id, data) => send('identify', { ...page(), id, data })
  };
  send('event', page());
})()`;

const SCRIPT = 'https://cloud.umami.is/script.js';
const view = { website: '00000000-0000-0000-0000-000000000000', url: '/umami', tag: 'first' };

let errors: Error[];
let warnings: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  warnings = [];
  page.on('pageerror', (error) => errors.push(error));
  page.on('console', (entry) => entry.type() === 'warning' && warnings.push(entry.text()));
  await page.route(/\/script\.js$/, (route) => route.fulfill({ contentType: 'text/javascript', body: script }));
});
test.afterEach(() => expect(errors).toEqual([]));

const reports = (page: Page) => page.evaluate(() => (window as unknown as { reports?: unknown[] }).reports ?? []);
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

test('passes the options to the script, and keeps calls from before it', async ({ page }) => {
  await page.goto('/umami');
  await expect
    .poll(() => reports(page))
    .toEqual([
      ['event', view],
      ['identify', { ...view, id: 'user-1', data: { plan: 'pro' } }],
      ['event', { ...view, name: 'Early', data: { a: 1 } }]
    ]);

  const element = page.locator('script[data-website-id]');
  await expect(element).toHaveCount(1);
  await expect(element).toHaveAttribute('src', SCRIPT);
  await expect(element).toHaveJSProperty('nonce', 'abc');
  await expect(element).toHaveAttribute('data-website-id', view.website);
  await expect(element).toHaveAttribute('data-exclude-search', 'true');
  await expect(element).toHaveAttribute('data-do-not-track', 'false');
  await expect(element).toHaveAttribute('data-domains', 'localhost,example.com');
  await expect(element).not.toHaveAttribute('data-host-url');
  expect(warnings.filter((text) => text.includes('Umami'))).toEqual([]);
});

test('sends events, and asks the latest beforeSend first', async ({ page }) => {
  await page.goto('/umami');
  await expect.poll(async () => (await reports(page)).length).toBe(3);
  await click(page, 'Sign up');
  await expect(page.locator('output')).toHaveText('before, after');
  await click(page, 'Secret');
  await click(page, 'Other tag');
  await click(page, 'Page view');
  await expect
    .poll(async () => (await reports(page)).slice(3))
    .toEqual([
      ['event', { ...view, name: 'Signup', data: { plan: 'pro' } }],
      ['event', { ...view, url: '/other', tag: 'second' }]
    ]);
});

test('asks a beforeSend that comes after the script, until it goes again', async ({ page }) => {
  await page.goto('/umami?plain');
  await expect.poll(async () => (await reports(page)).length).toBe(3);
  await click(page, 'Filter');
  await click(page, 'Secret');
  await click(page, 'Sign up');
  await click(page, 'Filter');
  await click(page, 'Secret');
  await expect
    .poll(async () => (await reports(page)).slice(3).map((report) => (report as [string, object])[1]))
    .toMatchObject([{ name: 'Signup', tag: 'first' }, { name: 'secret' }]);
});

test('loads the script of an instance of your own', async ({ page }) => {
  await page.goto('/umami?own');
  await expect.poll(async () => (await reports(page)).length).toBe(3);
  await expect(page.locator('script[data-website-id]')).toHaveAttribute('src', 'https://stats.example.com/script.js');
});

for (const [name, answer] of [
  ['is blocked', undefined],
  ['has something else in its place', { contentType: 'text/javascript', body: '' }]
] as const) {
  test(`goes on when the script ${name}`, async ({ page }) => {
    await page.route(SCRIPT, (route) => (answer ? route.fulfill(answer) : route.abort()));
    await page.goto('/umami');
    await click(page, 'Sign up');
    await expect(page.locator('output')).toHaveText('before, after');
    await click(page, 'Sign up');
    await expect(page.locator('output')).toHaveText('before, after, before, after');
  });
}

test('tries again when the component comes back after a failure', async ({ page }) => {
  await page.route(SCRIPT, (route) => route.abort());
  await page.goto('/umami');
  await click(page, 'Sign up');
  await expect(page.locator('output')).toHaveText('before, after');
  await page.unroute(SCRIPT);
  await click(page, 'Toggle');
  await click(page, 'Toggle');
  await expect.poll(() => reports(page)).toEqual([['event', view]]);
  await click(page, 'Sign up');
  await expect.poll(async () => (await reports(page)).length).toBe(2);
});

test('waits for the trigger, and the calls with it', async ({ page }) => {
  await page.goto('/umami?later');
  await expect(page.locator('script[data-website-id]')).toHaveCount(0);
  await click(page, 'Sign up');
  await expect(page.locator('output')).toHaveText('before, after');
  expect((await reports(page)).map((report) => (report as [string, { name?: string }])[1].name)).toEqual([
    undefined,
    undefined,
    'Early',
    'Signup'
  ]);
});

test('ends the waiting when the component goes before the trigger', async ({ page }) => {
  await page.goto('/umami?later');
  // Without the pointer, which would be an interaction
  const press = (name: string) => page.getByRole('button', { name, exact: true }).dispatchEvent('click');
  await press('Sign up');
  await expect(page.locator('output')).toHaveText('before');
  await press('Toggle');
  await expect(page.locator('output')).toHaveText('before, after');
  await press('Toggle');
  await page.mouse.move(10, 10);
  await expect.poll(() => reports(page)).toEqual([['event', view]]);
});

test('warns when there is no component, and goes on', async ({ page }) => {
  await page.goto('/umami?off');
  expect(warnings).toContain('svelte-third-parties: Umami has not been initialized');
  await click(page, 'Sign up');
  await expect(page.locator('output')).toHaveText('before, after');
  await click(page, 'Toggle');
  await expect.poll(() => reports(page)).toEqual([['event', view]]);
});

test('works with the tag that a page has of its own', async ({ page }) => {
  await page.route('**/umami?off', async (route) => {
    const response = await route.fetch();
    const own = `<script src="${SCRIPT}" data-website-id="own"></script>`;
    await route.fulfill({ response, body: (await response.text()).replace('<head>', `<head>${own}`) });
  });
  await page.goto('/umami?off');
  await expect
    .poll(() => reports(page))
    .toEqual([
      ['event', { website: 'own', url: '/umami' }],
      ['identify', { website: 'own', url: '/umami', id: 'user-1', data: { plan: 'pro' } }],
      ['event', { website: 'own', url: '/umami', name: 'Early', data: { a: 1 } }]
    ]);
});
