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

  const commands = (await readCommands(page)).map(({ values }) => values.slice(0, 2));
  expect(commands).toEqual([
    ['consent', 'default'],
    ['consent', 'default'],
    ['consent', 'update'],
    ['js', expect.any(Date)],
    ['config', 'G-TEST']
  ]);
});

test('GoogleTagManager starts with the consent defaults and an earlier choice', async ({ page }) => {
  await page.goto('/gtmConsent');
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
    ['consent', 'update', { ad_storage: 'granted' }]
  ]);

  await toggle.click();
  await toggle.click();
  expect(await readCommands(page, 'customLayer')).toHaveLength(started.length);
  expect(await readCommands(page)).toEqual([]);
});
