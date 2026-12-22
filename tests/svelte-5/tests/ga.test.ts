import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const readCommands = (page: Page, name = 'dataLayer') =>
  page.evaluate((name) => {
    const layer = (window as unknown as Record<string, object[] | undefined>)[name] ?? [];
    return layer.map((entry) => ({
      type: Object.prototype.toString.call(entry),
      values: Array.from(entry as ArrayLike<unknown>)
    }));
  }, name);

const gtagScripts = 'script[src^="https://www.googletagmanager.com/gtag/js"]';

for (const via of ['a hard load', 'client-side navigation']) {
  test(`queues js, config and the events of children in order after ${via}`, async ({ page }) => {
    if (via === 'a hard load') {
      await page.goto('/ga');
    } else {
      await page.goto('/');
      await page.getByRole('link', { name: 'GA' }).click();
    }

    await expect(page.locator(gtagScripts)).toHaveCount(1);
    await expect(page.locator(gtagScripts)).toHaveAttribute(
      'src',
      'https://www.googletagmanager.com/gtag/js?id=G-TEST'
    );

    const commands = await readCommands(page);
    expect(commands.map(({ type }) => type)).toEqual(Array(3).fill('[object Arguments]'));
    expect(commands[0].values[0]).toBe('js');
    expect(commands[1].values).toEqual(['config', 'G-TEST']);
    expect(commands[2].values).toEqual(['event', 'mounted', { page: 'ga' }]);
  });
}

test('does not load or configure the tag again when the component is mounted again', async ({ page }) => {
  await page.goto('/ga');
  await page.getByRole('link', { name: 'Top' }).click();
  await page.getByRole('link', { name: 'GA' }).click();
  await expect(page.getByRole('heading', { name: 'GA' })).toBeVisible();

  await expect(page.locator(gtagScripts)).toHaveCount(1);
  const names = (await readCommands(page)).map(({ values }) => values[0]);
  expect(names).toEqual(['js', 'config', 'event', 'event']);
});

test('applies dataLayerName, debugMode and nonce', async ({ page }) => {
  await page.goto('/gaOptions');
  const script = page.locator(gtagScripts);
  await expect(script).toHaveAttribute('src', 'https://www.googletagmanager.com/gtag/js?id=G-TEST&l=customLayer');
  expect(await script.evaluate((element: HTMLScriptElement) => element.nonce)).toBe('abc');

  await page.getByRole('button', { name: 'Send GA event' }).click();
  const commands = await readCommands(page, 'customLayer');
  expect(commands.slice(1).map(({ values }) => values)).toEqual([
    ['config', 'G-TEST', { debug_mode: true }],
    ['event', 'clicked']
  ]);
  expect(await readCommands(page)).toEqual([]);
});

test('sends events to the new layer when dataLayerName changes', async ({ page }) => {
  await page.goto('/gaOptions');
  await page.getByRole('button', { name: 'Change layer' }).click();
  await page.getByRole('button', { name: 'Send GA event' }).click();
  await page.evaluate(() => (window as unknown as { gtag: (...command: unknown[]) => void }).gtag('consent', 'update'));

  const commands = await readCommands(page, 'otherLayer');
  expect(commands.map(({ values }) => values[0])).toEqual(['js', 'config', 'event', 'consent']);
});

test('keeps a gtag function that another snippet defined', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { gtag: () => 'other snippet' });
  });
  await page.goto('/gaOptions');
  await page.getByRole('button', { name: 'Change layer' }).click();
  await expect(page.locator(gtagScripts)).toHaveCount(2);

  expect(await page.evaluate(() => (window as unknown as { gtag: () => unknown }).gtag())).toBe('other snippet');
});

test('sendGAEvent only warns before GA is initialized', async ({ page }) => {
  await page.goto('/');
  const warning = page.waitForEvent('console', (message) => message.type() === 'warning');
  await page.getByRole('button').click();
  expect((await warning).text()).toContain('GA has not been initialized');
  expect(await readCommands(page)).toEqual([]);
});
