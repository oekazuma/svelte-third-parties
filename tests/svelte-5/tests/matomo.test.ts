import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Behaves as the real one was measured to do: it applies some commands before all others, throws for one that it does
 * not know, and forgets what has waited for the consent at each page view.
 */
const script = `(() => {
  const FIRST = ['setTrackerUrl', 'setSiteId', 'requireConsent', 'disableCookies', 'enableLinkTracking'];
  const settings = (window.settings = {});
  const reports = (window.reports = []);
  let url = location.href, title = '', referrer = document.referrer, waiting;
  const send = (report) => (waiting ? waiting.push(report) : reports.push(report));
  const commands = {
    setCustomUrl: (value) => (url = value),
    setDocumentTitle: (value) => (title = value),
    setReferrerUrl: (value) => (referrer = value),
    trackPageView() { if (waiting) waiting = []; send(['page', title, url, referrer]); },
    trackEvent: (...event) => send(['event', ...event.filter((value) => value !== undefined), url]),
    requireConsent: () => (waiting = []),
    setConsentGiven() { reports.push(...waiting); waiting = undefined; }
  };
  for (const name of ['setTrackerUrl', 'setSiteId', 'disableCookies', 'enableLinkTracking', 'enableHeartBeatTimer', 'setUserId'])
    commands[name] = (value) => (settings[name] = value ?? true);
  const push = ([name, ...values]) => {
    if (!commands[name]) throw new TypeError(name + ' was not found');
    commands[name](...values);
  };
  const queue = window._paq;
  for (const command of queue.filter(([name]) => FIRST.includes(name))) push(command);
  for (const command of queue.filter(([name]) => !FIRST.includes(name))) push(command);
  window.waiting = () => waiting;
  window._paq = { push };
})()`;

const SCRIPT = 'https://matomo.example.com/matomo.js';

let errors: Error[];
let warnings: string[];
let root: string;
test.beforeEach(async ({ page, baseURL }) => {
  errors = [];
  warnings = [];
  root = `${baseURL}/matomo`;
  page.on('pageerror', (error) => errors.push(error));
  page.on('console', (entry) => entry.type() === 'warning' && warnings.push(entry.text()));
  await page.route(/\/(matomo\.js|stats\/script\.js)$/, (route) =>
    route.fulfill({ contentType: 'text/javascript', body: script })
  );
});
test.afterEach(() => expect(errors).toEqual([]));

const reports = (page: Page) => page.evaluate(() => (window as unknown as { reports?: unknown[] }).reports ?? []);
const settings = (page: Page) => page.evaluate(() => (window as unknown as { settings?: object }).settings);
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const go = async (page: Page, name: string) => {
  await page.getByRole('link', { name }).click();
  await expect(page.getByRole('heading')).toHaveText(name);
};
const scripts = (page: Page) => page.locator(`script[src="${SCRIPT}"]`);

const early = (url = root) => ['event', 'Page', 'Early', url];
const first = (referrer = '') => ['page', 'First page', root, referrer];
const next = (referrer = root) => ['page', 'Next page', `${root}/next`, referrer];

/** Holds the script back until the returned function is called. */
async function holdScript(page: Page) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(SCRIPT, async (route) => {
    await held;
    await route.fallback();
  });
  return release;
}

test('counts every page once, with its own title, address and referrer', async ({ page }) => {
  await page.goto('/matomo');
  await expect.poll(() => reports(page)).toEqual([first(), early()]);
  await go(page, 'Next');
  await go(page, 'First');
  await page.goBack();
  await expect.poll(async () => (await reports(page)).slice(2)).toEqual([next(), first(`${root}/next`), next()]);

  await expect(scripts(page)).toHaveCount(1);
  await expect(scripts(page)).toHaveJSProperty('nonce', 'abc');
  expect(await settings(page)).toEqual({
    enableLinkTracking: true,
    setTrackerUrl: 'https://matomo.example.com/matomo.php',
    setSiteId: '7'
  });
  expect(warnings.filter((text) => text.includes('Matomo'))).toEqual([]);
});

test('passes the calls on', async ({ page }) => {
  await page.goto('/matomo');
  await expect.poll(async () => (await reports(page)).length).toBe(2);
  await click(page, 'Sign up');
  await click(page, 'Page view');
  await go(page, 'Next');
  const other = new URL('/other', root).href;
  await expect
    .poll(async () => (await reports(page)).slice(2))
    .toEqual([['event', 'Newsletter', 'Sign up', 'Footer', 3, root], ['page', 'Other', other, root], next(other)]);
});

test('takes other files, and the options of the tracker', async ({ page, baseURL }) => {
  await page.goto('/matomo?options');
  await expect(page.locator('script[src$="/stats/script.js"]')).toHaveCount(1);
  await expect
    .poll(() => settings(page))
    .toEqual({
      disableCookies: true,
      enableLinkTracking: true,
      enableHeartBeatTimer: 30,
      setTrackerUrl: `${baseURL}/stats/send`,
      setSiteId: '7',
      setUserId: '42'
    });
});

test('reads the title of a page without server-side rendering', async ({ page }) => {
  await page.goto('/matomo/client');
  await expect.poll(async () => (await reports(page))[0]).toEqual(['page', 'Client page', `${root}/client`, '']);
});

test('keeps the address of each page that the visitor has seen before the script', async ({ page }) => {
  const release = await holdScript(page);
  await page.goto('/matomo', { waitUntil: 'commit' });
  await go(page, 'Next');
  // `afterNavigate` runs a moment after the heading has changed
  const counted = () =>
    page.evaluate(() => (window as unknown as { _paq: string[][] })._paq.filter(([name]) => name === 'trackPageView'));
  await expect.poll(async () => (await counted()).length).toBe(2);
  await click(page, 'Sign up');
  release();
  await expect
    .poll(() => reports(page))
    .toEqual([first(), early(), next(), ['event', 'Newsletter', 'Sign up', 'Footer', 3, `${root}/next`]]);
});

test('leaves the first page to the page with `auto`', async ({ page }) => {
  await page.goto('/matomo?manual');
  await go(page, 'Next');
  const start = `${root}?manual`;
  await expect
    .poll(async () => (await reports(page)).slice(1))
    .toEqual([['page', 'First page', start, ''], next(start)]);
});

test('waits for the trigger, and the calls with it', async ({ page }) => {
  await page.goto('/matomo?later');
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Sign up');
  await expect.poll(async () => (await reports(page)).length).toBe(3);
});

test('sends nothing before the consent', async ({ page }) => {
  await page.goto('/matomo?consent');
  await expect.poll(() => settings(page)).toBeTruthy();
  await go(page, 'Next');
  const counted = () => page.evaluate(() => (window as unknown as { waiting: () => unknown[] }).waiting());
  await expect.poll(counted).toEqual([next(`${root}?consent`)]);
  await click(page, 'Sign up');
  expect(await reports(page)).toEqual([]);
  await click(page, 'Accept');
  expect(await reports(page)).toEqual([
    next(`${root}?consent`),
    ['event', 'Newsletter', 'Sign up', 'Footer', 3, `${root}/next`]
  ]);
});

test('drops the calls from before the component, and counts once when it comes back', async ({ page }) => {
  await page.goto('/matomo?off');
  await go(page, 'Next');
  await click(page, 'Sign up');
  expect(warnings).toContain('svelte-third-parties: Matomo has not been initialized');
  for (let i = 0; i < 3; i++) await click(page, 'Toggle');
  await expect.poll(() => reports(page)).toEqual([next('')]);
  await expect(scripts(page)).toHaveCount(1);
});

test('goes on when the script is blocked, and tries again with the next component', async ({ page }) => {
  await page.route(SCRIPT, (route) => route.abort());
  const failed = page.waitForEvent('requestfailed');
  await page.goto('/matomo');
  await failed;
  await go(page, 'Next');
  await expect(scripts(page)).toHaveCount(0);
  await page.unroute(SCRIPT);
  await click(page, 'Toggle');
  await click(page, 'Toggle');
  await expect.poll(() => reports(page)).toEqual([first(), early(), next()]);
});

const entries = (page: Page) => page.evaluate(() => (window as unknown as { _mtm?: unknown[] })._mtm ?? []);
const start = { 'mtm.startTime': expect.any(Number), event: 'mtm.Start' };

test('loads the container of the Tag Manager once', async ({ page }) => {
  await page.goto('/matomoTagManager');
  const container = page.locator('script[src="https://matomo.example.com/js/container_MADEUP.js"]');
  await expect(container).toHaveCount(1);
  await expect(container).toHaveJSProperty('nonce', 'abc');
  await click(page, 'Sign up');
  for (let i = 0; i < 2; i++) await click(page, 'Toggle');
  expect(await entries(page)).toEqual([{ plan: 'pro' }, start, { event: 'sign-up' }]);
  await expect(container).toHaveCount(1);
});

test('takes the URL of the container as it is', async ({ page }) => {
  await page.goto('/matomoTagManager?url');
  await expect(
    page.locator('script[src="https://cdn.matomo.cloud/example.matomo.cloud/container_MADEUP.js"]')
  ).toHaveCount(1);
});

test('keeps the entries for the container until the component and its trigger', async ({ page }) => {
  await page.goto('/matomoTagManager?off&later');
  // `evaluate` clicks without the pointer events that a visitor causes
  for (const name of ['Sign up', 'Toggle'])
    await page.getByRole('button', { name }).evaluate((button) => (button as HTMLButtonElement).click());
  expect(await entries(page)).toEqual([{ plan: 'pro' }, { event: 'sign-up' }, start]);
  const container = page.locator('script[src$="/container_MADEUP.js"]');
  await expect(container).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(container).toHaveCount(1);
});
