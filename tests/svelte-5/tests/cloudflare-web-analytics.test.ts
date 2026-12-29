import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** The real one keeps its settings in the same global. */
const script = `window.__cfBeacon = JSON.parse(document.currentScript.dataset.cfBeacon);`;

const SCRIPT = 'https://static.cloudflareinsights.com/beacon.min.js';

test.beforeEach(({ page }) =>
  page.route('https://static.cloudflareinsights.com/**', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: script })
  )
);

const settings = (page: Page) => page.evaluate(() => (window as { __cfBeacon?: object }).__cfBeacon);
const beacons = (page: Page) => page.locator('script[data-cf-beacon]');
const toggle = (page: Page) => page.getByRole('button', { name: 'Toggle' }).click();

test('loads the script once, with the token', async ({ page }) => {
  await page.goto('/cloudflareWebAnalytics');
  await expect.poll(() => settings(page)).toEqual({ token: 'made-up' });
  await expect(beacons(page)).toHaveAttribute('src', SCRIPT);
  await expect(beacons(page)).toHaveJSProperty('nonce', 'abc');
  await toggle(page);
  await toggle(page);
  await expect(beacons(page)).toHaveCount(1);
});

test('can count only the first page', async ({ page }) => {
  await page.goto('/cloudflareWebAnalytics?first');
  await expect.poll(() => settings(page)).toEqual({ token: 'made-up', spa: false });
});

test('waits for the trigger', async ({ page }) => {
  await page.goto('/cloudflareWebAnalytics?later');
  await expect(beacons(page)).toHaveCount(0);
  await page.mouse.move(10, 10);
  await expect.poll(() => settings(page)).toEqual({ token: 'made-up' });
});

test('tries again when the component comes back after a failure', async ({ page }) => {
  await page.route(SCRIPT, (route) => route.abort());
  const failed = page.waitForEvent('requestfailed');
  await page.goto('/cloudflareWebAnalytics');
  await failed;
  await expect(beacons(page)).toHaveCount(0);
  await page.unroute(SCRIPT);
  await toggle(page);
  await toggle(page);
  await expect.poll(() => settings(page)).toEqual({ token: 'made-up' });
});

test('adds nothing when Cloudflare has put its script into the page', async ({ page }) => {
  await page.route('**/cloudflareWebAnalytics', async (route) => {
    const response = await route.fetch();
    const own = `<script defer src="${SCRIPT}/v1" data-cf-beacon='{"token":"own"}'></script>`;
    await route.fulfill({ response, body: (await response.text()).replace('</body>', `${own}</body>`) });
  });
  await page.goto('/cloudflareWebAnalytics');
  await expect.poll(() => settings(page)).toEqual({ token: 'own' });
  await toggle(page);
  await toggle(page);
  await expect(beacons(page)).toHaveCount(1);
});
