import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const WIDGETS = 'https://platform.twitter.com/widgets.js';

/** Behaves as the real one was measured to do with public posts. */
const widgets = `window.twttr = {
  ready: (callback) => setTimeout(callback),
  widgets: {
    async createTweet(id, element, options) {
      if (id === 'abc') return new Promise(() => {});
      await new Promise((resolve) => setTimeout(resolve, 50));
      if (id === '1') return undefined;
      const post = document.createElement('div');
      post.className = 'twitter-tweet';
      post.textContent = id + ' ' + JSON.stringify(options);
      element.append(post);
      return post;
    }
  }
};`;

test.beforeEach(async ({ page }) => {
  await page.route(WIDGETS, (route) => route.fulfill({ contentType: 'text/javascript', body: widgets }));
});

const scripts = (page: Page) => page.locator(`script[src="${WIDGETS}"]`);
const post = (page: Page) => page.getByTestId('post');
const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).evaluate((button) => (button as HTMLButtonElement).click());
const log = async (page: Page) => ((await page.locator('output').textContent()) ?? '').split(', ').filter(Boolean);

test('shows a link until the post loads near the viewport', async ({ page }) => {
  await page.goto('/x');
  const link = post(page).getByRole('link', { name: 'https://x.com/i/status/20' });
  await expect(link).toHaveAttribute('href', 'https://x.com/i/status/20');
  await expect(page.getByTestId('other')).toHaveText('Hello from X');
  await expect(post(page)).toHaveCSS('min-height', '225px');
  await expect(post(page)).toHaveClass(/(^| )mine( |$)/);
  await expect(scripts(page)).toHaveCount(0);

  await post(page).scrollIntoViewIfNeeded();
  await expect(post(page)).toHaveText('20 {"theme":"light","width":325,"lang":"ja","dnt":true}');
  await expect(page.getByTestId('other')).toHaveText('30 {"dnt":false}');
  await expect(post(page)).toHaveCSS('min-height', '0px');
  await expect(scripts(page)).toHaveCount(1);
  expect(await scripts(page).evaluate((script: HTMLScriptElement) => script.nonce)).toBe('abc');
  expect(await log(page)).toEqual(['load']);
});

test('draws the post again only when something changes', async ({ page }) => {
  await page.goto('/x');
  await post(page).scrollIntoViewIfNeeded();
  await expect.poll(() => log(page)).toEqual(['load']);
  await click(page, 'Same props');
  await page.waitForTimeout(200);
  expect(await log(page)).toEqual(['load']);

  // The second change comes while the first post is still loading
  await page.evaluate(async () => {
    const click = (name: string) =>
      [...document.querySelectorAll('button')].find((b) => b.textContent === name)!.click();
    click('Dark');
    await new Promise((resolve) => setTimeout(resolve));
    click('Other post');
  });
  await expect(post(page)).toHaveText('40 {"theme":"dark","width":325,"lang":"ja","dnt":true}');
  await expect.poll(() => log(page)).toEqual(['load', 'load']);

  await click(page, 'Toggle');
  await expect(post(page)).toHaveCount(0);
  await click(page, 'Toggle');
  await expect(post(page)).toContainText('40 {');
  await expect(scripts(page)).toHaveCount(1);
});

test('keeps the link when there is no such post', async ({ page }) => {
  await page.goto('/x');
  await post(page).scrollIntoViewIfNeeded();
  await expect.poll(() => log(page)).toEqual(['load']);
  for (const [name, id] of [
    ['Deleted post', '1'],
    ['No ID', 'abc']
  ]) {
    await click(page, name);
    await expect
      .poll(async () => (await log(page)).at(-1))
      .toBe(`svelte-third-parties: there is no public post with the ID ${id}`);
    await expect(post(page)).toHaveText(`https://x.com/i/status/${id}`);
    await expect(post(page)).toHaveCSS('min-height', '0px');
  }
  await click(page, 'Other post');
  await expect(post(page)).toContainText('40 {');
});

test('keeps the link when the script is blocked', async ({ page }) => {
  await page.route(WIDGETS, (route) => route.abort());
  await page.goto('/x');
  await post(page).scrollIntoViewIfNeeded();
  await expect.poll(() => log(page)).toEqual(['svelte-third-parties: the script of X failed to load']);
  await expect(post(page)).toHaveText('https://x.com/i/status/20');
  await expect(page.getByTestId('other')).toHaveText('Hello from X');
});

for (const response of ['load', 'abort'] as const) {
  test(`waits for the script of the page, also when that ends with ${response}`, async ({ page }) => {
    let end = () => {};
    const held = new Promise<void>((resolve) => (end = resolve));
    await page.route(
      WIDGETS,
      async (route) => {
        await held;
        if (response === 'abort') await route.abort();
        else await route.fulfill({ contentType: 'text/javascript', body: widgets });
      },
      { times: 1 }
    );
    await page.goto('/x');
    // The snippet of X, which a page may also run after it has loaded
    await page.evaluate((url) => {
      const queue: (() => void)[] = [];
      Object.assign(window, { twttr: { _e: queue, ready: (callback: () => void) => queue.push(callback) } });
      document.head.append(Object.assign(document.createElement('script'), { src: url }));
    }, WIDGETS);
    await post(page).scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    expect(await log(page)).toEqual([]);
    end();
    await expect(post(page)).toContainText('20 {');
    await expect(scripts(page)).toHaveCount(1);
  });
}

test('loads the posts again after a client-side navigation', async ({ page }) => {
  await page.goto('/x');
  await post(page).scrollIntoViewIfNeeded();
  await expect(post(page)).toContainText('20 {');
  await page.getByRole('link', { name: 'Top' }).click();
  await expect(post(page)).toHaveCount(0);
  await page.goBack();
  await expect(post(page)).toBeAttached();
  await page.getByTestId('other').scrollIntoViewIfNeeded();
  await expect(post(page)).toContainText('20 {');
  await expect(scripts(page)).toHaveCount(1);
});
