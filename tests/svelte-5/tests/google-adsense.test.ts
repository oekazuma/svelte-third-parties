import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Behaves as the real one was measured to do. `push` takes the first element that has no ad and marks it at once. One
 * without a width is lost then. Commands from before the script are carried out later, where nothing catches an error.
 */
const script = `(() => {
  const waiting = Array.isArray(window.adsbygoogle) ? window.adsbygoogle : [];
  window.ads = [];
  const push = () => {
    const element = [...document.querySelectorAll('ins.adsbygoogle')].find((ins) => !ins.dataset.adsbygoogleStatus);
    if (!element) throw new Error("adsbygoogle.push() error: All 'ins' elements already have ads in them.");
    element.dataset.adsbygoogleStatus = 'done';
    if (!element.offsetWidth) throw new Error('adsbygoogle.push() error: No slot size for availableWidth=0');
    window.ads.push(element.dataset.adSlot);
    element.append(document.createElement('iframe'));
    if (element.dataset.adFormat) element.style.height = '280px';
    setTimeout(() => (element.dataset.adStatus = element.dataset.adSlot === 'unfilled' ? 'unfilled' : 'filled'), 100);
  };
  window.adsbygoogle = { loaded: true, push };
  for (const command of waiting) setTimeout(push);
})()`;

const SCRIPT = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const isScript = (url: URL) => url.href.startsWith(SCRIPT);

let errors: Error[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.route(isScript, (route) => route.fulfill({ contentType: 'text/javascript', body: script }));
});
test.afterEach(() => expect(errors).toEqual([]));

const ads = (page: Page) => page.evaluate(() => (window as unknown as { ads?: string[] }).ads ?? []);
const scripts = (page: Page) =>
  page.locator('script[src*="adsbygoogle"]').evaluateAll((all) => all.map((element) => element.getAttribute('src')));
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

test('the server renders the place of the ad without the class that Google looks for', async ({ request }) => {
  const html = await (await request.get('/googleAdsense')).text();
  const first = html.match(/<ins[^>]*data-testid="first"[^>]*>/)![0];
  expect(first).toContain('data-ad-client="ca-pub-0000000000000000"');
  expect(first).toContain('data-ad-slot="1"');
  expect(first).toContain('style="min-height: 100px"');
  expect(html).not.toContain('adsbygoogle');
  expect(html).not.toContain('Our own words');
});

test('loads the script once and asks for one ad for each element', async ({ page }) => {
  await page.goto('/googleAdsense');
  await expect(page.getByTestId('first')).toHaveAttribute('data-ad-status', 'filled');
  expect(await scripts(page)).toEqual([`${SCRIPT}?client=ca-pub-0000000000000000`]);
  await expect(page.locator('script[src*="adsbygoogle"]')).toHaveAttribute('crossorigin', 'anonymous');
  expect((await ads(page)).sort()).toEqual(['1', 'unfilled', 'unfilled']);

  const first = page.getByTestId('first');
  await expect(first).toHaveClass(/(^| )mine( |$)/);
  await expect(first).toHaveCSS('display', 'block');
  await expect(first).toHaveAttribute('data-ad-format', 'auto');
  await expect(first).toHaveAttribute('data-full-width-responsive', 'true');
  await expect(first).toHaveAttribute('data-adtest', 'on');
  const kept = page.getByTestId('kept');
  await expect(kept).toHaveAttribute('data-ad-layout-key', '-fb+5w');
  await expect(kept).toHaveAttribute('data-full-width-responsive', 'false');
  await expect(kept).toHaveCSS('display', 'inline-block');
});

test('uses the script that the page already has', async ({ page }) => {
  await page.route('/googleAdsense', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('<head>', `<head><script async src="${SCRIPT}"></script>`);
    await route.fulfill({ response, body });
  });
  await page.goto('/googleAdsense');
  await expect(page.getByTestId('first')).toHaveAttribute('data-ad-status', 'filled');
  expect(await scripts(page)).toEqual([SCRIPT]);
});

test('shares the script with the one for Auto ads', async ({ page }) => {
  await page.goto('/googleAdsense?auto');
  await expect(page.getByTestId('first')).toHaveAttribute('data-ad-status', 'filled');
  await expect(page.locator('output')).toHaveText('auto');
  expect(await scripts(page)).toEqual([`${SCRIPT}?client=ca-pub-0000000000000000`]);
});

test('waits until an ad has a width', async ({ page }) => {
  await page.goto('/googleAdsense');
  await expect(page.getByTestId('first')).toHaveAttribute('data-ad-status', 'filled');
  await page.waitForTimeout(300);
  expect(await ads(page)).not.toContain('2');

  await click(page, 'Show');
  await expect(page.getByTestId('hidden')).toHaveAttribute('data-ad-status', 'filled');
  expect((await ads(page)).filter((slot) => slot === '2')).toHaveLength(1);
  await expect(page.locator('output')).toBeEmpty();
});

test('shows the fallback when Google has no ad', async ({ page }) => {
  await page.goto('/googleAdsense');
  await expect(page.getByText('Our own words')).toBeVisible();
  await expect(page.getByTestId('replaced')).toHaveCount(0);
  await expect(page.getByTestId('kept')).toHaveAttribute('data-ad-status', 'unfilled');
  await expect(page.getByTestId('kept')).toHaveCSS('height', '250px');
  await expect(page.locator('output')).toBeEmpty();
});

test('asks for another ad only when the page renders a new component', async ({ page }) => {
  await page.goto('/googleAdsense');
  const first = page.getByTestId('first');
  await expect(first).toHaveAttribute('data-ad-status', 'filled');
  const count = async () => (await ads(page)).length;
  const before = await count();

  await click(page, 'Same ad');
  await expect(first).toHaveClass(/(^| )yours( |$)/);
  await expect(first).toHaveClass(/(^| )adsbygoogle( |$)/);
  await expect(first).toHaveCSS('height', '280px');
  await click(page, 'Other slot');
  await expect(first).toHaveAttribute('data-ad-slot', '4');
  await page.waitForTimeout(300);
  expect(await count()).toBe(before);

  await click(page, 'New ad');
  await expect(first).toHaveAttribute('data-ad-status', 'filled');
  expect((await ads(page)).slice(before)).toEqual(['4']);
});

test('asks for no second ad when the fallback goes', async ({ page }) => {
  await page.goto('/googleAdsense');
  await expect(page.getByText('Our own words')).toBeVisible();
  await expect(page.getByTestId('kept')).toHaveAttribute('data-ad-status', 'unfilled');
  const before = (await ads(page)).length;

  await click(page, 'No fallback');
  await expect(page.getByTestId('replaced')).toHaveCount(1);
  await page.waitForTimeout(300);
  expect(await ads(page)).toHaveLength(before);

  await click(page, 'Another');
  await expect(page.getByTestId('another')).toHaveAttribute('data-ad-status', 'filled');
  await expect(page.getByTestId('replaced')).not.toHaveAttribute('data-adsbygoogle-status');
});

test('asks for nothing when the visitor leaves before the script has loaded', async ({ page }) => {
  let answer!: () => void;
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route(isScript, async (route) => {
    await answered;
    await route.fulfill({ contentType: 'text/javascript', body: script });
  });
  await page.goto('/googleAdsense', { waitUntil: 'commit' });
  await page.getByRole('link', { name: 'Top' }).click();
  await expect(page.getByTestId('first')).toHaveCount(0);
  answer();
  await page.waitForFunction(() => 'ads' in window);
  await page.waitForTimeout(300);
  expect(await ads(page)).toEqual([]);
});

test('shows the fallback when the script is blocked, and tries again with the next ad', async ({ page }) => {
  await page.route(isScript, (route) => route.abort());
  await page.goto('/googleAdsense');
  await expect(page.getByText('Our own words')).toBeVisible();
  await expect(page.getByTestId('hidden')).toHaveCount(0);
  await expect(page.getByTestId('first')).toHaveCount(1);
  await expect(page.locator('output')).toHaveText(/^svelte-third-parties: .*, svelte-third-parties: [^,]*$/);

  await page.route(isScript, (route) => route.fulfill({ contentType: 'text/javascript', body: script }));
  await click(page, 'Another');
  await expect(page.getByTestId('another')).toHaveAttribute('data-ad-status', 'filled');
  expect(await ads(page)).toEqual(['3']);
});

test('shows the fallback when a content blocker puts an empty script in place', async ({ page }) => {
  await page.route(isScript, (route) =>
    route.fulfill({ contentType: 'text/javascript', body: 'window.adsbygoogle = { loaded: true, push() {} }' })
  );
  await page.goto('/googleAdsense');
  await expect(page.getByText('Our own words')).toBeVisible();
  await expect(page.locator('output')).toHaveText(/^svelte-third-parties: [^,]*$/);
});

test('waits for its trigger', async ({ page }) => {
  await page.goto('/googleAdsense?later');
  await page.waitForTimeout(300);
  expect(await scripts(page)).toEqual([]);
  await page.keyboard.press('Shift');
  await expect(page.getByTestId('first')).toHaveAttribute('data-ad-status', 'filled');
});
