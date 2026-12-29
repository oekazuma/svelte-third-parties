import { createHash } from 'node:crypto';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Behaves as the real one was measured to do. It starts only with options, and replaces the function of the page. */
const script = `(() => {
  window.reports = [];
  let options;
  const report = (name, { props, callback } = {}) => {
    window.reports.push([name, { ...options.customProperties?.(name), ...props }]);
    if (callback) setTimeout(() => callback({ status: 202 }));
  };
  const init = (given = {}) => {
    if (window.plausible.l) return console.warn('Plausible analytics script was already initialized, skipping init');
    const queue = window.plausible.q ?? [];
    // The real one writes its defaults into the object of the page
    options = Object.assign(given, { logging: true });
    window.options = Object.keys(given);
    report('pageview');
    for (const call of queue) report(...call);
    window.plausible = Object.assign(report, { init, l: true });
  };
  window.plausible ??= {};
  if (window.plausible.o) init(window.plausible.o);
  window.plausible.init = init;
})()`;

const SCRIPT = 'https://plausible.io/js/pa-test.js';

let errors: Error[];
let warnings: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  warnings = [];
  page.on('pageerror', (error) => errors.push(error));
  page.on('console', (entry) => entry.type() === 'warning' && warnings.push(entry.text()));
  await page.route(SCRIPT, (route) => route.fulfill({ contentType: 'text/javascript', body: script }));
});
test.afterEach(() => {
  expect(errors).toEqual([]);
  expect(warnings.filter((text) => text.includes('Plausible'))).toEqual([]);
});

const reports = (page: Page) => page.evaluate(() => (window as unknown as { reports?: unknown[] }).reports ?? []);
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

test('the server renders the children and no script', async ({ request }) => {
  const html = await (await request.get('/plausible')).text();
  expect(html).toContain('Children');
  expect(html).not.toContain('plausible.io');
});

test('starts Plausible with the options, and keeps events from before the script', async ({ page }) => {
  await page.goto('/plausible');
  await expect
    .poll(() => reports(page))
    .toEqual([
      ['pageview', { name: 'pageview', clicks: 0 }],
      ['Early', { name: 'Early', clicks: 0 }]
    ]);
  expect(await page.evaluate(() => (window as unknown as { options: string[] }).options)).toContain('hashBasedRouting');
  await expect(page.locator('output')).toHaveText('Early {"status":202}');

  const element = page.locator(`script[src="${SCRIPT}"]`);
  await expect(element).toHaveCount(1);
  await expect(element).toHaveJSProperty('nonce', 'abc');
  await expect(element).toHaveAttribute('data-domain', 'example.com');
  await expect(element).not.toHaveAttribute('crossorigin');

  await click(page, 'Sign up');
  await click(page, 'Leave');
  expect((await reports(page)).slice(2)).toEqual([
    ['Signup', { name: 'Signup', clicks: 1, plan: 'pro' }],
    ['Left', { name: 'Left', clicks: 1 }]
  ]);
  await expect(page.locator('output')).toContainText('Signup {"status":202}');
});

test('starts once, also when the component comes back', async ({ page }) => {
  await page.goto('/plausible');
  await expect.poll(async () => (await reports(page)).length).toBe(2);
  await click(page, 'Again');
  await expect.poll(async () => (await reports(page)).length).toBe(3);
  await expect(page.locator(`script[src="${SCRIPT}"]`)).toHaveCount(1);
});

test('calls the callbacks when the script is blocked, and tries again later', async ({ page }) => {
  await page.route(SCRIPT, (route) => route.abort());
  await page.goto('/plausible');
  await expect(page.locator('output')).toHaveText('Early undefined');
  await click(page, 'Sign up');
  await expect(page.locator('output')).toHaveText('Early undefined, Signup undefined');

  await page.unroute(SCRIPT);
  await page.route(SCRIPT, (route) => route.fulfill({ contentType: 'text/javascript', body: script }));
  await click(page, 'Again');
  await expect
    .poll(() => reports(page))
    .toEqual([
      ['pageview', { name: 'pageview', clicks: 1 }],
      ['Early', { name: 'Early', clicks: 1 }]
    ]);
});

test('calls the callbacks when something else has answered in place of the script', async ({ page }) => {
  await page.route(SCRIPT, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto('/plausible');
  await expect(page.locator('output')).toHaveText('Early undefined');
  await click(page, 'Sign up');
  await expect(page.locator('output')).toHaveText('Early undefined, Signup undefined');
});

test('does nothing until it is enabled', async ({ page }) => {
  await page.goto('/plausible?off');
  await expect(page.locator('output')).toHaveText('Early undefined');
  await expect(page.locator(`script[src="${SCRIPT}"]`)).toHaveCount(0);
  await click(page, 'Enable');
  await expect.poll(() => reports(page)).toEqual([['pageview', { name: 'pageview', clicks: 0 }]]);
});

test('waits for the trigger, and the events with it', async ({ page }) => {
  await page.goto('/plausible?later');
  await expect(page.locator(`script[src="${SCRIPT}"]`)).toHaveCount(0);
  await click(page, 'Sign up');
  await expect
    .poll(async () => (await reports(page)).map((report) => (report as string[])[0]))
    .toEqual(['pageview', 'Early', 'Signup']);
});

test('runs a pinned script only when its content is right', async ({ page }) => {
  const headers = { 'access-control-allow-origin': '*' };
  await page.route(SCRIPT, (route) => route.fulfill({ contentType: 'text/javascript', headers, body: script }));
  const hash = createHash('sha256').update(script).digest('base64');
  await page.goto(`/plausible?integrity=${encodeURIComponent(`sha256-${hash}`)}`);
  await expect(page.locator('output')).toHaveText('Early {"status":202}');
  await expect(page.locator(`script[src="${SCRIPT}"]`)).toHaveAttribute('crossorigin', 'anonymous');

  await page.goto(`/plausible?integrity=${encodeURIComponent(`sha256-${'A'.repeat(43)}=`)}`);
  await expect(page.locator('output')).toHaveText('Early undefined');
  expect(await reports(page)).toEqual([]);
});

test('works with the older script, which does not say that it has run', async ({ page }) => {
  const older = `(() => {
    const queue = window.plausible?.q ?? [];
    window.reports = [];
    window.plausible = (name, options) => { window.reports.push(name); options?.callback?.({ status: 202 }); };
    window.plausible('pageview');
    for (const call of queue) window.plausible(...call);
  })()`;
  await page.route(SCRIPT, (route) => route.fulfill({ contentType: 'text/javascript', body: older }));
  await page.goto('/plausible');
  await click(page, 'Sign up');
  await expect(page.locator('output')).toHaveText('Early {"status":202}, Signup {"status":202}');
  expect(await reports(page)).toEqual(['pageview', 'Early', 'Signup']);
});

test('starts also when the page has the line that collects events, but no script', async ({ page }) => {
  await page.route('**/plausible', async (route) => {
    const response = await route.fetch();
    const line = `<script>window.plausible = window.plausible || function() { (window.plausible.q = window.plausible.q || []).push(arguments) }</script>`;
    await route.fulfill({ response, body: (await response.text()).replace('<head>', `<head>${line}`) });
  });
  await page.goto('/plausible');
  await expect
    .poll(async () => (await reports(page)).map((report) => (report as string[])[0]))
    .toEqual(['pageview', 'Early']);
  await expect(page.locator('output')).toHaveText('Early {"status":202}');
});

test('leaves a page alone that has the script already', async ({ page }) => {
  await page.route('**/plausible', async (route) => {
    const response = await route.fetch();
    const own = `<script>window.plausible=function(){(plausible.q=plausible.q||[]).push(arguments)};plausible.o={own:1}</script><script async src="${SCRIPT}"></script>`;
    await route.fulfill({ response, body: (await response.text()).replace('<head>', `<head>${own}`) });
  });
  await page.goto('/plausible');
  await expect(page.locator('output')).toHaveText('Early {"status":202}');
  expect(await page.evaluate(() => (window as unknown as { options: string[] }).options)).toEqual(['own', 'logging']);
  await expect(page.locator(`script[src="${SCRIPT}"]`)).toHaveCount(1);
});
