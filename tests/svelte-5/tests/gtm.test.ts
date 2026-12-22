import { expect, test } from './fixtures';

test('queues the dataLayer prop before gtm.js and applies every option', async ({ page, baseURL }) => {
  await page.route('**/metrics/**', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto('/gtm');

  const script = page.locator('script[src*="/metrics/"]');
  await expect(script).toHaveCount(1);
  await expect(script).toHaveAttribute(
    'src',
    `${baseURL}/metrics/?id=GTM-TEST&l=customLayer&gtm_auth=AUTH&gtm_preview=env-1&gtm_cookies_win=x`
  );
  expect(await script.evaluate((element: HTMLScriptElement) => element.nonce)).toBe('abc');

  await page.getByRole('button').click();
  const layer = await page.evaluate(() => (window as unknown as { customLayer: object[] }).customLayer);
  expect(layer).toEqual([
    { user_id: 'example-user' },
    { 'gtm.start': expect.any(Number), event: 'gtm.js' },
    { event: 'clicked' }
  ]);
});

test('uses the default layer even when gtmScriptUrl names another one', async ({ page, baseURL }) => {
  await page.route('**/metrics/**', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto('/gtmUrl');
  await expect(page.locator('script[src*="/metrics/"]')).toHaveAttribute('src', `${baseURL}/metrics/?id=GTM-TEST`);
});
