import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Behaves as the real one was measured to do: it reports the canonical address, and the first page by itself. */
const script = `(() => {
  const { dataset } = document.currentScript;
  window.reports = [];
  const here = () => document.querySelector('link[rel=canonical]')?.href ?? location.href;
  window.fathom = {
    siteId: dataset.site,
    trackPageview(options = {}) { window.reports.push(['view', options.url ?? here(), this.siteId]); },
    trackEvent: (name, options = {}) => window.reports.push(['event', name, options]),
    trackGoal: (code, cents) => window.reports.push(['goal', code, cents]),
    setSite(id) { this.siteId = id; },
    blockTrackingForMe: () => localStorage.setItem('blockFathomTracking', true),
    enableTrackingForMe: () => localStorage.removeItem('blockFathomTracking')
  };
  if (dataset.auto !== 'false') setTimeout(() => window.fathom.trackPageview());
})()`;

const SCRIPT = 'https://cdn.usefathom.com/script.js';
const view = (name: string, site = 'MADEUP') => ['view', `https://example.com/${name}`, site];
const early = ['event', 'Early', {}];

let errors: Error[];
let warnings: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  warnings = [];
  page.on('pageerror', (error) => errors.push(error));
  page.on('console', (entry) => entry.type() === 'warning' && warnings.push(entry.text()));
  await page.route(/com\/script\.js$/, (route) => route.fulfill({ contentType: 'text/javascript', body: script }));
});
test.afterEach(() => expect(errors).toEqual([]));

const reports = (page: Page) => page.evaluate(() => (window as unknown as { reports?: unknown[] }).reports ?? []);
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const go = async (page: Page, name: string) => {
  await page.getByRole('link', { name }).click();
  await expect(page.getByRole('heading')).toHaveText(name);
};
const scripts = (page: Page) => page.locator('script[data-site]');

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

test('counts every page once, with its own canonical address', async ({ page }) => {
  await page.goto('/fathom');
  await expect.poll(() => reports(page)).toEqual([early, view('first')]);
  await go(page, 'Next');
  await go(page, 'First');
  await page.goBack();
  await expect.poll(async () => (await reports(page)).slice(2)).toEqual([view('next'), view('first'), view('next')]);

  await expect(scripts(page)).toHaveCount(1);
  await expect(scripts(page)).toHaveAttribute('src', SCRIPT);
  await expect(scripts(page)).toHaveJSProperty('nonce', 'abc');
  await expect(scripts(page)).toHaveAttribute('data-site', 'MADEUP');
  await expect(scripts(page)).not.toHaveAttribute('data-auto');
  expect(warnings.filter((text) => text.includes('Fathom'))).toEqual([]);
});

test('passes the calls on', async ({ page }) => {
  await page.goto('/fathom');
  await expect.poll(async () => (await reports(page)).length).toBe(2);
  for (const name of ['Sign up', 'Other site', 'Page view']) await click(page, name);
  expect((await reports(page)).slice(2)).toEqual([
    ['event', 'Sign up', { _value: 100 }],
    ['goal', 'GOAL', 5],
    view('other', 'OTHER')
  ]);
  for (const [name, state] of [
    ['Block', 'false'],
    ['Enable', 'true']
  ]) {
    await click(page, name);
    await click(page, 'Enabled?');
    await expect(page.locator('output')).toHaveText(state);
  }
});

test('writes the options into the attributes of the script', async ({ page }) => {
  await page.goto('/fathom?options');
  await expect(scripts(page)).toHaveAttribute('src', 'https://stats.example.com/script.js');
  for (const [name, value] of Object.entries({
    'honor-dnt': 'true',
    canonical: 'false',
    'included-domains': 'localhost,example.com',
    'excluded-domains': 'preview.example.com',
    spa: 'history'
  })) {
    await expect(scripts(page)).toHaveAttribute(`data-${name}`, value);
  }
});

test('counts the page once that the visitor has gone to before the script', async ({ page }) => {
  const release = await holdScript(page);
  await page.goto('/fathom', { waitUntil: 'commit' });
  await go(page, 'Next');
  await click(page, 'Page view');
  release();
  await expect.poll(async () => (await reports(page)).length).toBe(3);
  expect(await reports(page)).toEqual([early, view('other'), view('next')]);
});

test('counts no page twice without the automatic page views', async ({ page }) => {
  const release = await holdScript(page);
  await page.goto('/fathom?manual', { waitUntil: 'commit' });
  await go(page, 'Next');
  release();
  await expect.poll(() => reports(page)).toEqual([view('next')]);
  await go(page, 'First');
  await expect.poll(() => reports(page)).toEqual([view('next'), view('first')]);
});

test('counts the page once that the visitor has come back to before the script', async ({ page }) => {
  const release = await holdScript(page);
  await page.goto('/fathom?manual', { waitUntil: 'commit' });
  for (const name of ['Next', 'First', 'Next']) await go(page, name);
  release();
  await expect.poll(() => reports(page)).toEqual([view('next')]);
  await go(page, 'First');
  await expect.poll(() => reports(page)).toEqual([view('next'), view('first')]);
});

test('counts the page that is open when the script arrives, also without another call', async ({ page }) => {
  const release = await holdScript(page);
  await page.goto('/fathom?once', { waitUntil: 'commit' });
  await go(page, 'Next');
  release();
  await expect.poll(() => reports(page)).toEqual([view('next')]);
});

test('waits for the trigger, and the calls with it', async ({ page }) => {
  await page.goto('/fathom?later');
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Sign up');
  await expect.poll(async () => (await reports(page)).length).toBe(4);
  expect(await reports(page)).toEqual(expect.arrayContaining([early, ['event', 'Sign up', { _value: 100 }]]));
});

test('starts with load(), which also runs on the server', async ({ page }) => {
  await page.goto('/fathom?load');
  await expect.poll(() => reports(page)).toEqual([early, view('first')]);
  await expect(scripts(page)).toHaveAttribute('data-spa', 'hash');
});

test('goes on when the script is blocked, and tries again with the next component', async ({ page }) => {
  await page.route(SCRIPT, (route) => route.abort());
  await page.goto('/fathom');
  await click(page, 'Sign up');
  await go(page, 'Next');
  await click(page, 'Enabled?');
  await expect(page.locator('output')).toHaveText('true');
  await page.unroute(SCRIPT);
  await click(page, 'Toggle');
  await click(page, 'Toggle');
  await expect.poll(() => reports(page)).toEqual([view('next')]);
});

test('warns when there is no component, and goes on', async ({ page }) => {
  await page.goto('/fathom?off');
  expect(warnings).toContain('svelte-third-parties: Fathom has not been initialized');
  await click(page, 'Sign up');
  await click(page, 'Toggle');
  await expect.poll(() => reports(page)).toEqual([view('first')]);
});

/** Gives the page a tag of its own. */
const addTag = (page: Page, attributes = '') =>
  page.route(/\/fathom(\?|$)/, async (route) => {
    const response = await route.fetch();
    const own = `<script src="${SCRIPT}" data-site="OWN" ${attributes} defer></script>`;
    await route.fulfill({ response, body: (await response.text()).replace('<head>', `<head>${own}`) });
  });

test('works with the tag that a page has of its own', async ({ page }) => {
  await addTag(page);
  await page.goto('/fathom');
  await expect.poll(async () => (await reports(page)).length).toBe(2);
  expect(await reports(page)).toContainEqual(view('first', 'OWN'));
  await expect(scripts(page)).toHaveCount(1);
});

for (const [name, address, attributes, expected] of [
  ['without automatic page views', '/fathom', 'data-auto="false"', [early, view('next', 'OWN')]],
  ['with automatic page views', '/fathom?manual', '', [view('next', 'OWN')]]
] as const) {
  test(`counts a page once with a tag of its own ${name}, whatever the component says`, async ({ page }) => {
    await addTag(page, attributes);
    const release = await holdScript(page);
    await page.goto(address, { waitUntil: 'commit' });
    await go(page, 'Next');
    release();
    await expect.poll(() => reports(page)).toEqual(expected);
    await go(page, 'First');
    await expect.poll(() => reports(page)).toEqual([...expected, view('first', 'OWN')]);
  });
}
