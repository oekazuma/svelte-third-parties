import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const click = (page: Page, name: string) => page.getByRole('button', { name }).click();

test.describe('Meta Pixel', () => {
  const start = [
    ['dataProcessingOptions', []],
    ['init', '1111111111111111', { em: 'a@example.com' }],
    ['track', 'PageView']
  ];
  const readQueue = (page: Page) =>
    page.evaluate(() => (window as unknown as { fbq: { queue: unknown[][] } }).fbq.queue);

  test('starts each pixel once and loads one script', async ({ page }) => {
    await page.goto('/meta');
    const script = page.locator('script[src="https://connect.facebook.net/en_US/fbevents.js"]');
    await expect(script).toHaveCount(1);
    expect(await readQueue(page)).toEqual(start);

    await click(page, 'Toggle first');
    await click(page, 'Toggle first');
    await click(page, 'Add second');
    await click(page, 'Send event');
    expect(await readQueue(page)).toEqual([
      ...start,
      ['init', '2222222222222222'],
      ['track', 'PageView'],
      ['track', 'Lead', { value: 1 }]
    ]);
    await expect(script).toHaveCount(1);
  });

  test('waits for its trigger with the commands in the queue', async ({ page }) => {
    await page.goto('/meta#later');
    const script = page.locator('script[src*="fbevents.js"]');
    expect(await readQueue(page)).toEqual(start);
    await expect(script).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(script).toHaveCount(1);
    expect(await readQueue(page)).toEqual(start);
  });

  test('keeps only the latest consent command, in front of the queue', async ({ page }) => {
    await page.goto('/meta#denied');
    expect(await readQueue(page)).toEqual([['consent', 'revoke'], ...start]);
    await click(page, 'Accept');
    expect(await readQueue(page)).toEqual([['consent', 'grant'], ...start]);
  });

  test('applies a choice that `onBeforeStart` restores', async ({ page }) => {
    await page.goto('/meta#saved');
    expect(await readQueue(page)).toEqual([['consent', 'revoke'], ...start]);
  });

  test('passes commands on once the script has taken over', async ({ page }) => {
    await page.goto('/meta');
    await page.evaluate(() => {
      const globals = window as unknown as { fbq: { callMethod?: unknown }; calls: unknown[][] };
      globals.calls = [];
      globals.fbq.callMethod = (...command: unknown[]) => globals.calls.push(command);
    });
    await click(page, 'Reject');
    await click(page, 'Send event');
    expect(await page.evaluate(() => (window as unknown as { calls: unknown[][] }).calls)).toEqual([
      ['consent', 'revoke'],
      ['track', 'Lead', { value: 1 }]
    ]);
    expect(await readQueue(page)).toEqual(start);
  });
});

test.describe('TikTok Pixel', () => {
  const start = [['identify', { email: 'a@example.com' }], ['page']];
  const readQueue = (page: Page) => page.evaluate(() => Array.from((window as unknown as { ttq: unknown[][] }).ttq));

  test('starts each pixel once and loads a script for each', async ({ page }) => {
    await page.goto('/tiktok');
    await expect(
      page.locator('script[src="https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=C0000000000000000001&lib=ttq"]')
    ).toHaveCount(1);
    expect(await readQueue(page)).toEqual(start);

    await click(page, 'Toggle first');
    await click(page, 'Toggle first');
    await click(page, 'Add second');
    await click(page, 'Send event');
    expect(await readQueue(page)).toEqual([...start, ['page'], ['track', 'Contact', { value: 1 }]]);
    await expect(page.locator('script[src*="tiktok.com"]')).toHaveCount(2);
    await expect(
      page.locator(
        'script[src="https://analytics.us.tiktok.com/i18n/pixel/events.js?sdkid=C0000000000000000002&lib=ttq"]'
      )
    ).toHaveCount(1);
  });

  test('holds the events until the visitor chooses', async ({ page }) => {
    await page.goto('/tiktok#denied');
    expect(await readQueue(page)).toEqual([['holdConsent'], ...start]);
    await click(page, 'Reject');
    await click(page, 'Accept');
    expect(await readQueue(page)).toEqual([['holdConsent'], ...start, ['revokeConsent'], ['grantConsent']]);
  });

  test('applies a choice that `onBeforeStart` restores', async ({ page }) => {
    await page.goto('/tiktok#saved');
    expect(await readQueue(page)).toEqual([start[0], ['revokeConsent'], start[1]]);
  });

  test('another pixel keeps the methods of a loaded script', async ({ page }) => {
    await page.goto('/tiktok');
    await page.evaluate(() => {
      const globals = window as unknown as { ttq: Record<string, unknown>; calls: unknown[][] };
      globals.calls = [];
      for (const method of ['page', 'track']) {
        globals.ttq[method] = (...args: unknown[]) => globals.calls.push([method, ...args]);
      }
    });
    await click(page, 'Add second');
    await click(page, 'Send event');
    expect(await page.evaluate(() => (window as unknown as { calls: unknown[][] }).calls)).toEqual([
      ['page'],
      ['track', 'Contact', { value: 1 }]
    ]);
  });
});

test('events without a pixel cause a warning', async ({ page }) => {
  const warnings: string[] = [];
  page.on('console', (message) => message.type() === 'warning' && warnings.push(message.text()));
  await page.goto('/noPixels');
  await click(page, 'Send Meta event');
  await click(page, 'Send TikTok event');
  expect(warnings).toEqual([
    'svelte-third-parties: Meta Pixel has not been initialized',
    'svelte-third-parties: TikTok Pixel has not been initialized'
  ]);
});
