import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { click, consoleError, fake, log, ordered, standIn, windows } from './paypal-stand-in';

test.beforeEach(({ page }) => standIn(page));

const order = { orderId: 'order' };
const token = { vaultSetupToken: 'token' };

/** What sets the buttons apart: the element, its label, the function of PayPal, the part of it, and what it gives. */
const buttons = [
  ['PayLaterOneTimePaymentButton', 'paypal-pay-later-button', null, 'PayLaterOneTime', 'paypal-payments', order],
  ['PayPalCreditOneTimePaymentButton', 'paypal-credit-button', null, 'PayPalCreditOneTime', 'paypal-payments', order],
  ['PayPalCreditSavePaymentButton', 'paypal-credit-button', null, 'PayPalCreditSave', 'paypal-payments', token],
  ['PayPalGuestPaymentButton', 'paypal-basic-card-button', null, 'PayPalGuestOneTime', 'paypal-guest-payments', order],
  ['PayPalSavePaymentButton', 'paypal-button', 'pay', 'PayPalSave', 'paypal-payments', token],
  [
    'PayPalSubscriptionButton',
    'paypal-button',
    'subscribe',
    'PayPalSubscription',
    'paypal-subscriptions',
    { subscriptionId: 'subscription' }
  ],
  ['VenmoOneTimePaymentButton', 'venmo-button', 'pay', 'VenmoOneTime', 'venmo-payments', order],
  ['VenmoSavePaymentButton', 'venmo-button', 'pay', 'VenmoSave', 'venmo-payments', token]
] as const;

const hook = (button: string) => `use${button.replace(/(Payment)?Button$/, 'PaymentSession')}`;
const inner = (page: Page, tag: string) => page.locator(tag).getByRole('button');

for (const [name, tag, label, method, part, data] of buttons) {
  test(`${name} takes the approval of the visitor`, async ({ page }) => {
    // Credit is only for saving
    await page.goto(`/paypalMethods?eligible&button=${name}${tag === 'paypal-credit-button' ? '&saving' : ''}`);
    await inner(page, tag).click();
    await click(page, 'Approve');
    await expect(log(page)).toHaveText(`approved ${JSON.stringify({ ...data, payerId: 'visitor' })} | approved`);
    await expect(windows(page)).toHaveCount(0);

    expect(await page.locator(tag).getAttribute('type')).toBe(label);
    const { sessions, starts } = await fake(page);
    expect(sessions).toEqual([
      { method: `create${method}PaymentSession`, options: ['onApprove', 'onCancel', 'onComplete'] }
    ]);
    expect(starts).toEqual([
      {
        presentationMode: 'auto',
        during: 'click',
        ...(name === 'VenmoOneTimePaymentButton' && { sandboxSupport: { enabled: true } })
      }
    ]);
  });

  test(`${hook(name)} is for a button of the page`, async ({ page }) => {
    await page.goto(`/paypalMethods?session=${hook(name)}`);
    await click(page, 'Start');
    await click(page, 'Approve');
    await expect(log(page)).toHaveText(`approved ${JSON.stringify({ ...data, payerId: 'visitor' })} | approved`);
    expect((await fake(page)).sessions.map((session) => session.method)).toEqual([`create${method}PaymentSession`]);

    await click(page, 'Start');
    await ordered(page);
    await click(page, 'Cancel');
    // The stand-in tells the ID only when it has it from the start, as PayPal does
    await expect(log(page)).toHaveText(
      new RegExp(`canceled ${name === 'PayPalSubscriptionButton' ? '{}' : JSON.stringify(data)} \\| canceled$`)
    );
    await expect(windows(page)).toHaveCount(0);
  });

  test(`${name} names the part of PayPal that is missing`, async ({ page }) => {
    const message = consoleError(page, new RegExp(`add "${part}"`));
    await page.goto(`/paypalMethods?none&button=${name}`);
    await message;
  });
}

test('Pay Later appears when PayPal offers it, and leaves no gap before', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { held: true }));
  const answer = async (request: number) => {
    await expect.poll(async () => (await fake(page)).finds.length).toBe(request);
    await page.evaluate(() => (window as unknown as { answer(): void }).answer());
  };
  await page.goto('/paypalMethods?eligible&button=PayLaterOneTimePaymentButton');
  const button = page.locator('paypal-pay-later-button');
  await expect(page.locator('.eligible')).toContainText('loading');
  expect(await button.evaluate((element) => element.getBoundingClientRect().height)).toBe(0);
  await answer(1);
  await expect(button).toBeVisible();

  // PayPal is asked again for another amount. A button that goes away in the meantime would close PayPal.
  await inner(page, 'paypal-pay-later-button').click();
  await ordered(page);
  await click(page, 'Other amount');
  await expect(page.locator('.eligible')).toContainText('loading');
  await expect(button).toBeVisible();
  await answer(2);
  await expect(page.locator('.eligible')).toContainText('done');
  await click(page, 'Approve');
  await expect(log(page)).toHaveText(/approved$/);

  await click(page, 'Yen');
  await answer(3);
  await expect(button).toBeHidden();
});

test('Pay Later appears with the answer that the server has', async ({ page }) => {
  await page.goto('/paypalMethods?hydrated&button=PayLaterOneTimePaymentButton');
  await expect(page.locator('paypal-pay-later-button')).toBeVisible();
  expect((await fake(page)).finds).toEqual([]);

  await page.goto('/paypalMethods?hydrated&session=usePayLaterOneTimePaymentSession');
  await expect(page.locator('#country')).toHaveText('DE');
  await page.goto('/paypalMethods?eligible&session=usePayLaterOneTimePaymentSession');
  await expect(page.locator('#country')).toHaveText('US');
});

test('the card form opens below the button, and the page does not move before', async ({ page }) => {
  await page.goto('/paypalMethods?below&button=PayPalGuestPaymentButton');
  const card = inner(page, 'paypal-basic-card-button');
  const top = () =>
    page.locator('#after').evaluate((element) => Math.round(element.getBoundingClientRect().top + scrollY));
  await expect(page.locator('#after')).toBeAttached();
  const before = await top();
  await page.locator('#after').scrollIntoViewIfNeeded();
  await expect(card).toBeEnabled();
  expect(await top()).toBe(before);

  await card.click();
  await ordered(page);
  await expect(page.locator('paypal-basic-card-container .paypal-window')).toHaveCount(1);
  await expect(card).toBeDisabled();
  await click(page, 'Close');
  await expect(log(page)).toHaveText('canceled {"orderId":"order"} | canceled');
  await expect(card).toBeEnabled();

  await card.click();
  await ordered(page);
  await click(page, 'Toggle');
  await expect(windows(page)).toHaveCount(0);
  await click(page, 'Toggle');
  await card.click();
  await click(page, 'Approve');
  await expect(log(page)).toHaveText(/\| approved \{"orderId":"order","payerId":"visitor"\} \| approved$/);
});

test('the card button works again after the page has closed the form', async ({ page }) => {
  await page.goto('/paypalMethods?session=usePayPalGuestPaymentSession');
  const card = inner(page, 'paypal-basic-card-button');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  for (const close of ['Cancel', 'Destroy']) {
    await card.click();
    await ordered(page);
    await expect(card).toBeDisabled();
    await click(page, close);
    await expect(windows(page)).toHaveCount(0);
    await expect(card).toBeEnabled();
  }
  await expect(log(page)).toHaveText('canceled {"orderId":"order"} | canceled');
});

test('the card button works after a client-side navigation', async ({ page }) => {
  await page.goto('/');
  // The router of SvelteKit takes this link as well
  await page.evaluate(() => {
    const href = '/paypalMethods?button=PayPalGuestPaymentButton';
    document.body.prepend(Object.assign(document.createElement('a'), { href, textContent: 'PayPal' }));
  });
  await page.getByRole('link', { name: 'PayPal' }).click();
  await inner(page, 'paypal-basic-card-button').click();
  await expect(windows(page)).toHaveCount(1);
});

test('after a redirect the answer goes to what the visitor has done', async ({ page }) => {
  await page.goto('/paypalMethods?redirect&token=order&PayerID=visitor');
  await expect(log(page)).toHaveText('approved {"orderId":"order","payerId":"visitor"} | approved');
  // Also when the address has both, so that it never belongs to two buttons
  for (const extra of ['', '&token=order']) {
    await page.goto(`/paypalMethods?redirect&approval_token_id=token&PayerID=visitor${extra}`);
    await expect(log(page)).toHaveText('approved {"vaultSetupToken":"token","payerId":"visitor"} | approved');
  }
});
