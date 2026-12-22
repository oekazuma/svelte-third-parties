import { expect, readCommands, test } from './fixtures';

test('GoogleAnalytics queues the consent defaults before js and passes the config fields', async ({ page }) => {
  await page.goto('/gaConsent');
  await page.getByRole('button', { name: 'Accept' }).click();

  const commands = await readCommands(page);
  expect(commands.map(({ type }) => type)).toEqual(Array(5).fill('[object Arguments]'));
  expect(commands.map(({ values }) => values)).toEqual([
    ['consent', 'default', { analytics_storage: 'denied', region: ['NO'], wait_for_update: 500 }],
    ['consent', 'default', { analytics_storage: 'granted' }],
    ['js', expect.any(Date)],
    ['config', 'G-TEST', { send_page_view: false, debug_mode: true }],
    ['consent', 'update', { analytics_storage: 'granted' }]
  ]);
});

test('a saved choice precedes the first page view', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('analytics', 'granted'));
  await page.goto('/gaConsent');
  await expect(page.locator('script[src*="gtag/js"]')).toHaveCount(1);

  const commands = (await readCommands(page)).map(({ values }) => values);
  expect(commands.slice(2)).toEqual([
    ['consent', 'update', { analytics_storage: 'granted' }],
    ['js', expect.any(Date)],
    ['config', 'G-TEST', expect.anything()]
  ]);
});

test('GoogleTagManager puts the consent defaults and an earlier choice before queued events', async ({ page }) => {
  await page.goto('/gtmConsent');
  await page.getByRole('button', { name: 'Send event' }).click();
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  const toggle = page.getByRole('button', { name: 'Toggle' });
  const script = page.locator('script[src*="gtm.js"]');
  await toggle.click();
  await expect(script).toHaveCount(1);
  await page.getByRole('button', { name: 'Accept ads' }).click();

  const started = await readCommands(page, 'customLayer');
  expect(started.map(({ type, values }) => (type === '[object Arguments]' ? values : type))).toEqual([
    ['consent', 'default', { ad_storage: 'denied', analytics_storage: 'denied' }],
    ['consent', 'update', { analytics_storage: 'granted' }],
    '[object Object]',
    '[object Object]',
    '[object Object]',
    ['consent', 'update', { ad_storage: 'granted' }]
  ]);

  await toggle.click();
  await toggle.click();
  expect(await readCommands(page, 'customLayer')).toHaveLength(started.length);
  expect(await readCommands(page)).toEqual([]);
});

test('the consent defaults do not repeat events that a loaded tag has handled', async ({ page }) => {
  await page.addInitScript(() => {
    const handled: unknown[] = [];
    // a loaded tag replaces `push` in the same way
    const customLayer = Object.assign([{ event: 'handled before' }], {
      push(...entries: unknown[]) {
        return handled.push(...entries.map((entry) => (entry as { event?: string }).event ?? 'command'));
      }
    });
    Object.assign(window, { customLayer, handled });
  });
  await page.goto('/gtmConsent');
  await page.getByRole('button', { name: 'Toggle' }).click();
  await expect(page.locator('script[src*="gtm.js"]')).toHaveCount(1);

  const handled = await page.evaluate(() => (window as unknown as { handled: string[] }).handled);
  expect(handled).toEqual(['command', 'command', 'gtm.js']);
});
