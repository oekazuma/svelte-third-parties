import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Behaves as the real one was measured to do. Only a post that exists tells its height. A profile first tells 0, and its
 * height when it is on the screen, as in Chromium.
 */
const embed = `<!doctype html>
<style>html, body { height: 100%; margin: 0; overflow: hidden }</style>
<body><script>
  const [, name, code, caption] = location.pathname.match(/^\\/(\\w+)\\/(?:(\\w+)\\/)?embed\\/(captioned\\/)?$/) ?? [];
  const tell = (type, details = {}) => parent.postMessage(JSON.stringify({ type, details }), '*');
  const measure = () => tell('MEASURE', { height: Math.round(innerWidth * 1.25 + 208 + (caption ? 100 : 0)) });
  if (name && !(code && name !== 'p')) {
    document.body.textContent = code === 'gone' ? 'The post may have been removed' : code ?? name;
    tell('LOADING');
    if (code !== 'gone') {
      if (code) measure();
      else tell('MEASURE', { height: 0 });
      tell('MOUNTED', { styles: [] });
      new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        measure();
        addEventListener('resize', measure);
      }).observe(document.body);
    }
  }
</script>`;

test.beforeEach(async ({ page }) => {
  await page.route('https://www.instagram.com/**', (route) => route.fulfill({ contentType: 'text/html', body: embed }));
});

const post = (page: Page) => page.getByTestId('post');
const frame = (page: Page) => post(page).locator('iframe');
const link = (page: Page) => post(page).getByRole('link');
const text = (page: Page) => post(page).frameLocator('iframe').locator('body');
const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).evaluate((button) => (button as HTMLButtonElement).click());
const log = async (page: Page) => ((await page.locator('output').textContent()) ?? '').split(', ').filter(Boolean);
/** A frame that waits is transparent, because the real one tells no height in Chromium with `visibility: hidden`. */
const expectShown = async (iframe: Locator, shown = true) => {
  await expect(iframe).toHaveCSS('opacity', shown ? '1' : '0');
  await expect(iframe).toHaveCSS('visibility', 'visible');
  await expect(iframe).toHaveJSProperty('inert', !shown);
};
const height = async (page: Page) => (await post(page).boundingBox())!.height;

test('shows a link until the post loads near the viewport, and keeps its place free', async ({ page }) => {
  await page.goto('/instagram');
  await expect(link(page)).toHaveText('View post on Instagram');
  await expect(link(page)).toHaveAttribute('href', 'https://www.instagram.com/p/first/');
  await expect(page.getByTestId('profile')).toHaveText('Hello from Instagram');
  await expect(post(page)).toHaveClass(/(^| )mine( |$)/);
  await expect(page.locator('iframe')).toHaveCount(0);
  const reserved = await height(page);

  await post(page).scrollIntoViewIfNeeded();
  await expect(text(page)).toHaveText('first');
  await expectShown(frame(page));
  await expect(frame(page)).toHaveAttribute('title', 'Instagram post');
  await expect(link(page)).toHaveCount(0);
  expect(await log(page)).toEqual(['load']);
  expect((await post(page).boundingBox())!.width).toBe(540);
  expect(Math.abs((await height(page)) - reserved)).toBeLessThan(1);
});

test('the server renders the link', async ({ request }) => {
  const html = await (await request.get('/instagram')).text();
  expect(html).toContain('href="https://www.instagram.com/p/first/"');
  expect(html).not.toContain('<iframe');
});

test('waits for the height of a profile until it is on the screen', async ({ page }) => {
  await page.goto('/instagram');
  const profile = page.getByTestId('profile');
  await post(page).evaluate((element) => element.scrollIntoView());
  await expectShown(profile.getByTitle('Someone'), false);
  await expect(profile).not.toBeInViewport();
  await page.waitForTimeout(3500);
  expect(await log(page)).toEqual(['load']);

  await profile.scrollIntoViewIfNeeded();
  await expectShown(profile.getByTitle('Someone'));
  await expect(profile).not.toContainText('Hello');
  await expect(profile.locator('iframe')).toHaveCSS('height', `${Math.round(298 * 1.25 + 208)}px`);
  expect(await log(page)).toEqual(['load']);
});

test('follows the height that Instagram reports', async ({ page }) => {
  await page.goto('/instagram');
  await post(page).scrollIntoViewIfNeeded();
  await expect(frame(page)).toHaveCSS('height', `${Math.round(538 * 1.25 + 208)}px`);
  await click(page, 'Wide');
  await expect(frame(page)).toHaveCSS('height', `${Math.round(698 * 1.25 + 208)}px`);
  await click(page, 'Low');
  await expect(post(page)).toHaveCSS('height', '200px');
  await post(page).hover();
  await page.mouse.wheel(0, 100);
  await expect.poll(() => post(page).evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await log(page)).toEqual(['load']);
});

test('is not wider than its container', async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 700 });
  await page.goto('/instagram');
  await click(page, 'Narrow');
  await post(page).scrollIntoViewIfNeeded();
  await expectShown(frame(page));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(280);
});

test('loads again only when the post changes, without an entry in the history', async ({ page }) => {
  await page.goto('/instagram');
  await post(page).scrollIntoViewIfNeeded();
  await expect.poll(() => log(page)).toEqual(['load']);
  const entries = await page.evaluate(() => history.length);
  await click(page, 'Same props');
  await page.waitForTimeout(300);
  expect(await log(page)).toEqual(['load']);

  await click(page, 'Other post');
  await expect(text(page)).toHaveText('second');
  await expect.poll(() => log(page)).toEqual(['load', 'load']);
  await click(page, 'Caption');
  await expect(frame(page)).toHaveAttribute('src', 'https://www.instagram.com/p/second/embed/captioned/');
  await expect(frame(page)).toHaveCSS('height', `${Math.round(538 * 1.25 + 308)}px`);
  await expect.poll(() => log(page)).toEqual(['load', 'load', 'load']);
  expect(await page.evaluate(() => history.length)).toBe(entries);
});

test('keeps the link when Instagram does not show the post', async ({ page }) => {
  await page.goto('/instagram');
  await post(page).scrollIntoViewIfNeeded();
  await expect.poll(() => log(page)).toEqual(['load']);

  await click(page, 'Deleted post');
  const deleted = 'https://www.instagram.com/p/gone/';
  await expect(link(page)).toHaveAttribute('href', deleted);
  await expect(link(page)).toBeVisible();
  await expectShown(frame(page), false);
  await expect.poll(() => log(page)).toEqual(['load', `svelte-third-parties: Instagram does not show ${deleted}`]);
  await link(page).click({ trial: true });
  await expectShown(frame(page), false);
  expect(await height(page)).toBeLessThan(100);

  await click(page, 'Other post');
  await expect(text(page)).toHaveText('second');
  await expectShown(frame(page));
  expect((await log(page)).at(-1)).toBe('load');
});

test('asks Instagram for nothing that it cannot show', async ({ page }) => {
  await page.goto('/instagram');
  await click(page, 'Story');
  await post(page).scrollIntoViewIfNeeded();
  const story = 'https://www.instagram.com/stories/someone/1/';
  await expect.poll(() => log(page)).toEqual([`svelte-third-parties: Instagram does not show ${story}`]);
  await expect(link(page)).toHaveAttribute('href', story);
  await expect(frame(page)).toHaveCount(0);
  await click(page, 'Same props');
  await page.waitForTimeout(100);
  expect(await log(page)).toHaveLength(1);
  await click(page, 'Other post');
  await expectShown(frame(page));
});

test('keeps the link when Instagram is blocked', async ({ page }) => {
  await page.route('https://www.instagram.com/**', (route) => route.abort());
  await page.goto('/instagram');
  await post(page).scrollIntoViewIfNeeded();
  await expect
    .poll(() => log(page), { timeout: 15_000 })
    .toContain('svelte-third-parties: Instagram does not show https://www.instagram.com/p/first/');
  await expect(link(page)).toBeVisible();
  await expectShown(frame(page), false);
  await expect(page.getByTestId('profile')).toHaveText('Hello from Instagram');
  await expect.poll(() => log(page)).toHaveLength(2);
});

test('shows a post that comes late', async ({ page }) => {
  await page.clock.install({ time: 0 });
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route('https://www.instagram.com/p/first/**', async (route) => {
    await held;
    await route.fallback();
  });
  await page.goto('/instagram');
  await page.clock.pauseAt(60_000);
  const requested = page.waitForRequest('https://www.instagram.com/p/first/**');
  await post(page).scrollIntoViewIfNeeded();
  await requested;
  const missing = 'svelte-third-parties: Instagram does not show https://www.instagram.com/p/first/';
  await page.clock.runFor(9000);
  expect(await log(page)).not.toContain(missing);
  await page.clock.runFor(2000);
  await expect.poll(() => log(page)).toContain(missing);
  answer();
  await expectShown(frame(page));
  await expect(link(page)).toHaveCount(0);
  expect((await log(page)).at(-1)).toBe('load');
});

test('takes messages only from Instagram in its own frame', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  const tell = `for (const data of ['no JSON', 'null', {}, '{"type":"MEASURE","details":{"height":5000}}']) `;
  await page.route('https://www.example.com/', (route) =>
    route.fulfill({ contentType: 'text/html', body: `<script>${tell} parent.postMessage(data, '*')</script>` })
  );
  await page.goto('/instagram');
  await post(page).scrollIntoViewIfNeeded();
  await expectShown(frame(page));
  const before = await frame(page).evaluate((iframe) => iframe.clientHeight);
  await page.evaluate(() => {
    const heard: unknown[] = Object.assign(window, { heard: [] }).heard;
    window.addEventListener('message', ({ data }) => String(data).includes('5000') && heard.push(data));
  });
  // The page itself, and another site in the frame
  await page.evaluate(`${tell} postMessage(data, '*')`);
  await frame(page).evaluate((iframe: HTMLIFrameElement) => (iframe.src = 'https://www.example.com/'));
  await expect.poll(() => page.evaluate('heard.length')).toBe(2);
  expect(await frame(page).evaluate((iframe) => iframe.clientHeight)).toBe(before);

  // The same words from Instagram, in a frame that tells no height of its own
  await click(page, 'Deleted post');
  await expect(text(page)).toHaveText('The post may have been removed');
  await text(page).evaluate(`${tell} parent.postMessage(data, '*')`);
  await expect(frame(page)).toHaveCSS('height', '5000px');
  expect(errors).toEqual([]);
});

test('loads the post again after a client-side navigation', async ({ page }) => {
  await page.goto('/instagram');
  await post(page).scrollIntoViewIfNeeded();
  await expectShown(frame(page));
  await page.getByRole('link', { name: 'Top' }).click();
  await expect(post(page)).toHaveCount(0);
  await page.goBack();
  await post(page).scrollIntoViewIfNeeded();
  await expect(text(page)).toHaveText('first');
  await expectShown(frame(page));
});
