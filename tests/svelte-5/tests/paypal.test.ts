import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { click, consoleError, fake, log, ordered, standIn, windows, type StandIn } from './paypal-stand-in';

const API = 'https://www.sandbox.paypal.com/web-sdk/v6/core';

test.beforeEach(({ page }) => standIn(page));

const scripts = (page: Page) => page.locator('script[src*="paypal.com/web-sdk"]');
const paypal = (page: Page) => page.locator('paypal-button').getByRole('button');

/** Errors that nobody has caught, for example rejected promises. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('the button loads PayPal when it comes near, and the page does not move', async ({ page }) => {
  await page.goto('/paypal?below');
  await expect(page.locator('#after')).toBeAttached();
  await page.waitForTimeout(300);
  await expect(scripts(page)).toHaveCount(0);

  // Rounded, because Firefox gives a slightly different value after scrolling
  const top = () =>
    page.locator('#after').evaluate((element) => Math.round(element.getBoundingClientRect().top + scrollY));
  const width = () => page.locator('paypal-button').evaluate((element) => element.getBoundingClientRect().width);
  const before = [await top(), await width()];
  await page.locator('#after').scrollIntoViewIfNeeded();
  await expect(paypal(page)).toBeEnabled();
  expect([await top(), await width()]).toEqual(before);

  await expect(scripts(page)).toHaveAttribute('src', API);
  expect(await scripts(page).evaluate((script) => (script as HTMLScriptElement).nonce)).toBe('abc');
  expect((await fake(page)).instances).toEqual([{ clientId: 'test', components: ['paypal-payments'] }]);
});

test('the button works after a client-side navigation', async ({ page }) => {
  await page.goto('/');
  // The router of SvelteKit takes this link as well
  await page.evaluate(() => {
    document.body.prepend(Object.assign(document.createElement('a'), { href: '/paypal', textContent: 'PayPal' }));
  });
  await page.getByRole('link', { name: 'PayPal' }).click();
  await paypal(page).click();
  await expect(windows(page)).toHaveCount(1);
});

test('the visitor approves the payment, or closes PayPal', async ({ page }) => {
  await page.goto('/paypal');
  await paypal(page).click();
  await click(page, 'Approve');
  await expect(log(page)).toHaveText('first approved first visitor | first approved');
  await expect(windows(page)).toHaveCount(0);
  expect((await fake(page)).starts).toEqual([{ presentationMode: 'auto', during: 'click' }]);

  await paypal(page).click();
  await ordered(page);
  await click(page, 'Close');
  await expect(log(page)).toHaveText(/first approved \| first canceled first \| first canceled$/);
});

test('an order that fails reaches `onError`, and the visitor can try again', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypal?noOrder');
  await paypal(page).click();
  await expect(log(page)).toHaveText('first error no order | first error');
  await expect(windows(page)).toHaveCount(0);
  await paypal(page).click();
  await expect(log(page)).toHaveText('first error no order | first error | first error no order | first error');
  expect(errors).toEqual([]);
});

test('without `onError` the reason is in the console', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypal?noOrder&noHandler');
  const message = consoleError(page, 'no order');
  await paypal(page).click();
  await message;
  expect(errors).toEqual([]);
});

test('an order that fails after the visitor has left is no second result', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypal?noOrder&slow');
  await paypal(page).click();
  const message = consoleError(page, 'no order');
  await click(page, 'Close');
  await click(page, 'Answer');
  await message;
  await expect(log(page)).toHaveText('first canceled undefined | first canceled');
  expect(errors).toEqual([]);
});

test('a blocked window reaches `onError`', async ({ page }) => {
  await page.goto('/paypal?popup');
  await page.evaluate(() => ((window as unknown as StandIn).blocked = true));
  await paypal(page).click();
  await expect(log(page)).toHaveText('first error unable to open popup | first error');
});

test('a payment keeps its options while the page changes', async ({ page }) => {
  await page.goto('/paypal');
  await paypal(page).click();
  await click(page, 'Same options');
  await click(page, 'Other cart');
  await click(page, 'Japanese');
  await expect.poll(async () => (await fake(page)).instances.length).toBe(2);
  await expect(windows(page)).toHaveCount(1);
  await click(page, 'Approve');
  await expect(log(page)).toHaveText('first approved first visitor | first approved');

  await paypal(page).click();
  await click(page, 'Approve');
  await expect(log(page)).toHaveText(/second approved second visitor \| second approved$/);
});

test('a payment goes on when the page changes to a redirect', async ({ page }) => {
  await page.goto('/paypal?noOrder&slow');
  await paypal(page).click();
  await expect(windows(page)).toHaveCount(1);
  await click(page, 'Redirect');
  await click(page, 'Answer');
  await expect(log(page)).toHaveText('first error no order | first error');
});

test('PayPal closes when the component goes away', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypal?slow');
  await paypal(page).click();
  await expect(windows(page)).toHaveCount(1);
  await click(page, 'Toggle');
  await expect(windows(page)).toHaveCount(0);
  await click(page, 'Answer');
  await page.waitForTimeout(200);
  await expect(log(page)).toBeEmpty();
  expect(errors).toEqual([]);

  await click(page, 'Toggle');
  await expect(paypal(page)).toBeEnabled();
  await expect(scripts(page)).toHaveCount(1);
});

test('a disabled button starts nothing, also from a script', async ({ page }) => {
  await page.goto('/paypal');
  await expect(paypal(page)).toBeEnabled();
  await click(page, 'Disable');
  await expect(paypal(page)).toBeDisabled();
  await page.locator('paypal-button').evaluate((element) => (element as HTMLElement).click());
  expect((await fake(page)).starts).toEqual([]);
  await click(page, 'Disable');
  await expect(paypal(page)).toBeEnabled();
});

test('only other settings make a new instance', async ({ page }) => {
  await page.goto('/paypal');
  await expect(paypal(page)).toBeEnabled();
  await click(page, 'Same settings');
  await click(page, 'Japanese');
  await expect
    .poll(async () => (await fake(page)).instances.map(({ locale }) => locale ?? 'none'))
    .toEqual(['none', 'ja-JP']);
  await expect(paypal(page)).toBeEnabled();
});

test('the client ID can come later, and a client token as a promise', async ({ page }) => {
  await page.goto('/paypal?later&status');
  await expect(page.locator('#status')).toHaveText('true pending');
  await expect(paypal(page)).toBeDisabled();
  await click(page, 'Same settings');
  await expect(page.locator('#status')).toHaveText('true resolved');
  await expect(page.locator('#instance')).toHaveText('function');
  await expect(paypal(page)).toBeEnabled();

  await page.goto('/paypal?promise&status');
  await expect(page.locator('#status')).toHaveText('true resolved');
  await expect(scripts(page)).toHaveAttribute('src', API.replace('sandbox.', ''));
  expect((await fake(page)).instances).toEqual([{ clientToken: 'token', components: ['paypal-payments'] }]);
});

test('a promise for the client ID that fails is an error', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypal?rejected&status');
  await expect(page.locator('#status')).toHaveText(/^true rejected .*the clientId of PayPal has failed$/);
  await expect(paypal(page)).toBeDisabled();
  expect(errors).toEqual([]);
});

test('a blocked script is an error, and the next component tries again', async ({ page }) => {
  await page.route(API, (route) => route.abort(), { times: 1 });
  await page.goto('/paypal?below&status');
  await expect(page.locator('#status')).toHaveText(/^true rejected .*failed to load$/);
  await expect(scripts(page)).toHaveCount(0);
  await page.locator('#after').scrollIntoViewIfNeeded();
  await expect(page.locator('#status')).toHaveText('true resolved');
});

test('a blocked script is requested once when a button and `usePayPal` ask for it', async ({ page }) => {
  let requests = 0;
  await page.route(API, (route) => {
    requests++;
    return route.abort();
  });
  // The hook waits for the page to load, so the button fails first
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/slow.png', async (route) => {
    await held;
    await route.abort();
  });
  await page.goto('/paypal?status&slowPage', { waitUntil: 'commit' });
  await expect(page.locator('#status')).toHaveText(/^true rejected/);
  release();
  await page.waitForLoadState('load');
  // The callback of the hook is ahead of this one
  await page.evaluate(() => new Promise((resolve) => (window.requestIdleCallback ?? setTimeout)(resolve)));
  await page.waitForTimeout(300);
  expect(requests).toBe(1);
});

test('the test environment and the real one do not mix', async ({ page }) => {
  await page.goto('/paypal?live&status');
  await expect(page.locator('#status').first()).toHaveText('true resolved');
  await expect(page.locator('#status').last()).toHaveText(/^true rejected .*already uses PayPal .*"sandbox"/);
  await expect(scripts(page)).toHaveCount(1);
  expect((await fake(page)).instances.map(({ clientId }) => clientId)).toEqual(['test']);
});

test('the older SDK of PayPal can be on the page', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { paypal: { version: '5.0.585' } }));
  await page.goto('/paypal');
  await paypal(page).click();
  await expect(windows(page)).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { paypal: object }).paypal)).toEqual({ version: '5.0.585' });
});

test('a script of the page is used', async ({ page }) => {
  await page.addInitScript((src) => {
    addEventListener('DOMContentLoaded', () => {
      document.head.append(Object.assign(document.createElement('script'), { src: `${src}?own` }));
    });
  }, API);
  await page.goto('/paypal');
  await expect(paypal(page)).toBeEnabled();
  await expect(scripts(page)).toHaveCount(1);
});

test('a button of the page starts, cancels and closes the payment', async ({ page }) => {
  await page.goto('/paypalOwnButton');
  await expect(page.locator('#session')).toHaveText('false');
  await click(page, 'Pay');
  await ordered(page);
  await click(page, 'Cancel');
  await expect(log(page)).toHaveText('result undefined | canceled own');
  await expect(windows(page)).toHaveCount(0);

  await click(page, 'Pay');
  await click(page, 'Destroy');
  await expect(windows(page)).toHaveCount(0);
  await click(page, 'Cancel');
  await expect(log(page)).toHaveText('result undefined | canceled own | result undefined');

  await click(page, 'Pay other');
  await click(page, 'Approve');
  await expect(log(page)).toHaveText(/approved other$/);
});

test('a second click closes the first payment', async ({ page }) => {
  await page.goto('/paypalOwnButton');
  await expect(page.locator('#session')).toHaveText('false');
  await click(page, 'Pay');
  await ordered(page);
  await click(page, 'Pay');
  await expect(windows(page)).toHaveCount(1);
  await expect(log(page)).toHaveText('result undefined | canceled own | result undefined');
  await click(page, 'Approve');
  await expect(log(page)).toHaveText(/approved own visitor$/);
  expect((await fake(page)).canceled).toBe(1);
});

test('a missing part of the SDK is an error', async ({ page }) => {
  await page.goto('/paypalOwnButton?venmo');
  await expect(page.locator('#session')).toHaveText(/^false .*add "paypal-payments"/);
  await click(page, 'Pay');
  await expect(log(page)).toHaveText(/^error .*add "paypal-payments".* \| result undefined$/);
});

test('with a redirect the page gets the address and the answer after the return', async ({ page }) => {
  await page.goto('/paypalOwnButton?redirect');
  await expect(page.locator('#session')).toHaveText('false');
  await click(page, 'Pay');
  await expect(log(page)).toHaveText('result {"redirectURL":"https://paypal.example/own"}');

  await page.goto('/paypalOwnButton?redirect&token=own&PayerID=visitor');
  await expect(log(page)).toHaveText('approved own visitor');
  // The address stays the same when the component appears again
  await click(page, 'Toggle');
  await click(page, 'Toggle');
  await expect(page.locator('#session')).toHaveText('false');
  await expect(log(page)).toHaveText('approved own visitor');

  await page.goto('/paypalOwnButton?redirect&token=own');
  await expect(log(page)).toHaveText('canceled own');

  // `token` can be something else on a page without a redirect
  await page.goto('/paypalOwnButton?token=own&PayerID=visitor');
  await expect(page.locator('#session')).toHaveText('false');
  await expect(log(page)).toBeEmpty();
});
