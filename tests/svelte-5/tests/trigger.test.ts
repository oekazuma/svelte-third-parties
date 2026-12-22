import { expect, readCommands, test } from './fixtures';

const commands = [
  ['consent', 'default', { ad_storage: 'denied' }],
  ['set', 'url_passthrough', true],
  ['js', expect.any(Date)],
  ['config', 'G-TEST']
];

test('`interaction` queues the commands and loads the script when the visitor uses the page', async ({ page }) => {
  await page.goto('/trigger');
  const script = page.locator('script[src*="/metrics/gtag.js"]');
  // `evaluate` clicks without the pointer events that a visitor causes
  const click = (name: string) =>
    page.getByRole('button', { name }).evaluate((button) => (button as HTMLButtonElement).click());

  // mounted again before the script is there
  await click('Toggle');
  await click('Toggle');
  await click('Send event');
  expect((await readCommands(page)).map(({ values }) => values)).toEqual([...commands, ['event', 'early']]);
  await expect(script).toHaveCount(0);

  await page.keyboard.press('Tab');
  await expect(script).toHaveAttribute('src', /\/metrics\/gtag\.js\?id=G-TEST$/);
  await page.keyboard.press('Tab');
  await expect(script).toHaveCount(1);
});

test('a component that is removed before its trigger loads nothing', async ({ page }) => {
  await page.goto('/trigger');
  await page.getByRole('button', { name: 'Toggle' }).evaluate((button) => (button as HTMLButtonElement).click());
  await page.keyboard.press('Tab');
  await expect(page.locator('script[src*="gtm.js"]')).toHaveCount(1);
  await expect(page.locator('script[src*="/metrics/gtag.js"]')).toHaveCount(0);
});

test('`idle` waits until the page has loaded', async ({ page }) => {
  let finishImage = () => {};
  const imageMayFinish = new Promise<void>((resolve) => (finishImage = resolve));
  await page.route('https://example.com/slow.png', async (route) => {
    await imageMayFinish;
    await route.fulfill({ status: 404 });
  });
  await page.goto('/trigger', { waitUntil: 'commit' });

  const script = page.locator('script[src*="gtm.js"]');
  expect(await readCommands(page, 'gtmLayer')).toHaveLength(1);
  await expect(script).toHaveCount(0);

  finishImage();
  await expect(script).toHaveAttribute('src', 'https://www.googletagmanager.com/gtm.js?id=GTM-TEST&l=gtmLayer');
});
