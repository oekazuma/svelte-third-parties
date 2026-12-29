import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Takes over the calls from `window.clarity.q` as the real one does, and fails like it when there is no such function. */
const script = `(() => {
  const queue = window.clarity.q ?? [];
  window.calls = [];
  window.clarity = (...args) => void window.calls.push(args);
  for (const args of queue) window.clarity(...args);
})()`;

const SCRIPT = 'https://www.clarity.ms/tag/made-up';
const denied = ['consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }];
const granted = ['consentv2', { ad_Storage: 'granted', analytics_Storage: 'granted' }];
const early = [
  ['identify', 'user-1', undefined, '/page', 'Name'],
  ['event', 'early']
];

let errors: Error[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.route(SCRIPT, (route) => route.fulfill({ contentType: 'text/javascript', body: script }));
});
test.afterEach(() => expect(errors).toEqual([]));

const calls = (page: Page) => page.evaluate(() => (window as unknown as { calls?: unknown[] }).calls ?? []);
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const scripts = (page: Page) => page.locator(`script[src^="https://www.clarity.ms/"]`);

test('sends the default consent first, then the calls from before the script', async ({ page }) => {
  await page.goto('/clarity');
  await expect.poll(() => calls(page)).toEqual([denied, ...early]);
  await expect(scripts(page)).toHaveAttribute('src', SCRIPT);
  await expect(scripts(page)).toHaveJSProperty('nonce', 'abc');
});

test('starts without any call before the script', async ({ page }) => {
  await page.goto('/clarity?plain&quiet');
  await expect(scripts(page)).toHaveCount(1);
  await click(page, 'Agree');
  await expect.poll(() => calls(page)).toEqual([granted]);
});

test('passes the calls on', async ({ page }) => {
  await page.goto('/clarity?plain');
  await expect.poll(() => calls(page)).toEqual(early);
  for (const name of ['Sign up', 'Agree', 'Agree in part', 'Old way']) await click(page, name);
  expect((await calls(page)).slice(2)).toEqual([
    ['set', 'plan', 'pro'],
    ['set', 'colors', ['red', 'blue']],
    ['upgrade', 'checkout'],
    ['event', 'signup'],
    granted,
    ['consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' }],
    ['consent', false]
  ]);
});

test('leaves out the default when the visitor has chosen already', async ({ page }) => {
  await page.goto('/clarity?off');
  await click(page, 'Agree');
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Toggle');
  await expect.poll(() => calls(page)).toEqual([...early, granted]);
});

test('loads the script once', async ({ page }) => {
  await page.goto('/clarity');
  await expect.poll(async () => (await calls(page)).length).toBe(3);
  await click(page, 'Toggle');
  await click(page, 'Toggle');
  await click(page, 'Sign up');
  await expect(scripts(page)).toHaveCount(1);
  expect(await calls(page)).toHaveLength(7);
});

test('waits for the trigger, and the calls with it', async ({ page }) => {
  await page.goto('/clarity?later');
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Sign up');
  await expect.poll(async () => (await calls(page)).length).toBe(7);
  expect((await calls(page))[0]).toEqual(denied);
});

test('starts with init(), which also runs on the server', async ({ page }) => {
  await page.goto('/clarity?init');
  await expect.poll(() => calls(page)).toEqual(early);
  await expect(scripts(page)).toHaveCount(1);
});

test('goes on when the script is blocked', async ({ page }) => {
  await page.route(SCRIPT, (route) => route.abort());
  await page.goto('/clarity');
  await click(page, 'Sign up');
  await click(page, 'Agree');
  await expect(scripts(page)).toHaveCount(0);
});

test('works with the tag that a page has of its own', async ({ page }) => {
  await page.route('**/clarity', async (route) => {
    const response = await route.fetch();
    const own = `<script>window.clarity = function () { (window.clarity.q ??= []).push(arguments); };</script>
      <script async src="${SCRIPT}"></script>`;
    await route.fulfill({ response, body: (await response.text()).replace('<head>', `<head>${own}`) });
  });
  await page.goto('/clarity');
  await expect.poll(() => calls(page)).toEqual(early);
  await expect(scripts(page)).toHaveCount(1);
});
