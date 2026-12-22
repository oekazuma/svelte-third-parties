import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Holds the answer to a request back until the returned function is called. Until then the page may not finish loading. */
async function hold(page: Page, url: string): Promise<() => void> {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(url, async (route) => {
    await released;
    await route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: '' });
  });
  return () => release();
}

const scripts = (page: Page, name: string) => page.locator(`script[src="https://example.com/${name}.js"]`);

/** Clicks without the pointer events that a visitor causes. */
const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).evaluate((button) => (button as HTMLButtonElement).click());

/** What the handlers of one script reported. */
const calls = async (page: Page, name: string) =>
  ((await page.locator('output').textContent()) ?? '').split(', ').filter((call) => call.startsWith(`${name} `));

test('loads the script once and reports when it is ready', async ({ page }) => {
  const release = await hold(page, 'https://example.com/widget.js');
  await page.goto('/script', { waitUntil: 'commit' });
  const script = scripts(page, 'widget');
  await expect(script).toHaveAttribute('id', 'widget');
  await expect(script).toHaveAttribute('data-key', '1');
  await expect(script).toHaveAttribute('data-on', 'true');
  await expect(script).toHaveAttribute('data-off', 'false');
  await expect(script).toHaveAttribute('crossorigin', 'anonymous');
  await expect(script).not.toHaveAttribute('data-empty');
  expect(await script.evaluate((element: HTMLScriptElement) => [element.async, element.nonce])).toEqual([false, 'abc']);

  await click(page, 'Second');
  expect(await calls(page, 'widget')).toEqual([]);
  release();
  await expect.poll(() => calls(page, 'widget')).toEqual(['widget load', 'widget ready DIV']);
  await expect.poll(() => calls(page, 'second')).toEqual(['second load', 'second ready DIV']);

  await click(page, 'Toggle');
  await click(page, 'Toggle');
  await expect.poll(() => calls(page, 'widget')).toEqual(['widget load', 'widget ready DIV', 'widget ready DIV']);
  await expect(script).toHaveCount(1);

  await click(page, 'Change src');
  await expect(scripts(page, 'other')).toHaveCount(1);
});

test('a script that fails is loaded again by the next component', async ({ page }) => {
  await page.route('https://example.com/widget.js', (route) => route.abort());
  await page.goto('/script');
  await expect.poll(() => calls(page, 'widget')).toEqual(['widget error']);

  await (
    await hold(page, 'https://example.com/widget.js')
  )();
  await click(page, 'Second');
  await expect.poll(() => calls(page, 'second')).toEqual(['second load', 'second ready DIV']);
  await expect(scripts(page, 'widget')).toHaveCount(1);
});

test('loads a script again that failed in another component of the library', async ({ page }) => {
  const url = 'https://connect.facebook.net/en_US/fbevents.js';
  await page.route(url, (route) => route.abort());
  await page.goto('/script');
  const failed = page.waitForEvent('requestfailed', (request) => request.url() === url);
  await click(page, 'Pixel');
  await failed;

  await (
    await hold(page, url)
  )();
  await click(page, 'Script of the pixel');
  await expect.poll(() => calls(page, 'pixel')).toEqual(['pixel load', 'pixel ready DIV']);
  await expect(page.locator(`script[src="${url}"]`)).toHaveCount(1);
});

test('a script that removes its own element runs only once', async ({ page }) => {
  await page.route('https://example.com/widget.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
      body: 'document.currentScript.remove(); window.runs = (window.runs ?? 0) + 1;'
    })
  );
  await page.goto('/script');
  await expect.poll(() => calls(page, 'widget')).toEqual(['widget load', 'widget ready DIV']);
  await expect(scripts(page, 'widget')).toHaveCount(0);

  await click(page, 'Toggle');
  await click(page, 'Toggle');
  await expect.poll(() => calls(page, 'widget')).toEqual(['widget load', 'widget ready DIV', 'widget ready DIV']);
  expect(await page.evaluate(() => (window as unknown as { runs: number }).runs)).toBe(1);
});

test('a component that is gone when the script loads is not ready', async ({ page }) => {
  const release = await hold(page, 'https://example.com/widget.js');
  await page.goto('/script', { waitUntil: 'commit' });
  await expect(scripts(page, 'widget')).toHaveCount(1);
  await click(page, 'Toggle');
  release();
  await expect.poll(() => calls(page, 'widget')).toEqual(['widget load']);
});

test('`trigger` delays the script only until it is there', async ({ page }) => {
  await page.goto('/script');
  await click(page, 'Lazy');
  await click(page, 'Lazy');
  await page.keyboard.press('Tab');
  await expect(scripts(page, 'lazy')).toHaveCount(0);

  await click(page, 'Lazy');
  await expect(scripts(page, 'lazy')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect.poll(() => calls(page, 'lazy')).toEqual(['lazy load', 'lazy ready DIV']);

  await click(page, 'Lazy');
  await click(page, 'Lazy');
  await expect.poll(() => calls(page, 'lazy')).toEqual(['lazy load', 'lazy ready DIV', 'lazy ready DIV']);
});

test('waits for a script in the HTML of the page and for the page with `lazyOnload`', async ({ page }) => {
  const release = await hold(page, 'https://example.com/head.js');
  await page.goto('/script', { waitUntil: 'commit' });
  await expect.poll(() => calls(page, 'widget')).toHaveLength(2);
  expect(await calls(page, 'head')).toEqual([]);
  await expect(scripts(page, 'next')).toHaveCount(0);

  release();
  await expect.poll(() => calls(page, 'head')).toEqual(['head load', 'head ready DIV']);
  await expect(scripts(page, 'head')).toHaveCount(1);
  await expect.poll(() => calls(page, 'next')).toEqual(['next load', 'next ready DIV']);
});
