import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

interface StandIn {
  fake: { names: string[]; drawn: number; updates: object[] };
}

/** Behaves as the real one was measured to do. The window of PayPal is a box on the page. */
const api = `(() => {
  const name = document.currentScript.dataset.namespace || 'paypal';
  const currency = new URL(document.currentScript.src).searchParams.get('currency');
  const fake = (window.fake ??= { names: [], drawn: 0, updates: [] });
  fake.names.push(name);
  // Another script with the same name takes away what the former one has drawn, and closes its window without a call
  window[name]?.end();
  const drawn = new Set();

  window[name] = {
    version: '5.0.585',
    end: () => drawn.forEach((close) => close()),
    Buttons(options) {
      const height = options.style?.height;
      if (height && (height < 25 || height > 55)) throw new Error('Expected style.height to be between 25px and 55px');
      let root, box, closed = false, enabled = true;
      const closeWindow = () => { box?.remove(); box = undefined; };
      const close = () => { closed = true; closeWindow(); root?.remove(); drawn.delete(close); };
      const fail = (error) => {
        closeWindow();
        if (options.onError) options.onError(error);
        else setTimeout(() => { throw error; });
      };
      const add = (parent, text, run) => {
        const button = document.createElement('button');
        button.textContent = text;
        button.onclick = run;
        parent.append(button);
        return button;
      };
      const pay = async (paymentSource) => {
        if (!enabled) return;
        let rejected = false;
        const actions = { reject: async () => { rejected = true; }, resolve: async () => {} };
        await options.onClick?.({ fundingSource: paymentSource }, actions);
        if (rejected) return;
        let orderID;
        box = document.createElement('div');
        box.className = 'paypal-window';
        const approve = add(box, 'Approve', async () => {
          closeWindow();
          try { await options.onApprove?.({ orderID, payerID: 'visitor' }, {}); } catch (error) { fail(error); }
        });
        approve.disabled = true;
        add(box, 'Close', () => { closeWindow(); options.onCancel?.({ orderID }, {}); });
        document.body.append(box);
        try {
          orderID = await options.createOrder({ paymentSource }, {});
          if (!orderID) throw new Error('Expected an order id to be passed');
          approve.disabled = false;
        } catch (error) {
          fail(error);
        }
      };
      return {
        isEligible: () => !options.fundingSource || ['paypal', 'card'].includes(options.fundingSource),
        async render(container) {
          if (closed) throw new Error('Could not find window in iframe');
          root = document.createElement('div');
          root.className = 'paypal-buttons';
          root.style.height = '162px';
          root.dataset.color = options.style?.color ?? 'gold';
          root.dataset.currency = currency;
          container.append(root);
          drawn.add(close);
          await new Promise((resolve) => setTimeout(resolve, 20));
          if (closed) throw new Error('zoid destroyed all components');
          fake.drawn++;
          add(root, 'PayPal', () => pay('paypal'));
          add(root, 'Card', () => pay('card'));
          // The buttons take clicks before this
          setTimeout(() => {
            if (closed) return;
            root.dataset.ready = '';
            options.onInit?.({}, {
              disable: async () => { enabled = false; },
              enable: async () => { if (closed) throw new Error('closed'); enabled = true; }
            });
          }, 100);
        },
        async updateProps(props) { fake.updates.push(props); Object.assign(options, props); },
        async close() { close(); }
      };
    }
  };
})();`;

test.beforeEach(async ({ page }) => {
  await page.route(/paypal\.com\/sdk\/js/, (route) => route.fulfill({ contentType: 'text/javascript', body: api }));
});

const scripts = (page: Page) => page.locator('script[src*="paypal.com/sdk/js"]');
const box = (page: Page) => page.locator('.box');
const paypal = (page: Page) => box(page).getByRole('button', { name: 'PayPal' });
const windows = (page: Page) => page.locator('.paypal-window');
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const log = (page: Page) => page.locator('output');
/** PayPal has called `onInit`. */
const ready = (page: Page, name = '.box') => expect(page.locator(`${name} [data-ready]`)).toBeVisible();
/** The buttons come from the script for this currency. */
const readyIn = (page: Page, currency: string) =>
  expect(page.locator(`.box [data-ready][data-currency="${currency}"]`)).toBeVisible();
const ordered = (page: Page) => expect(page.getByRole('button', { name: 'Approve', exact: true })).toBeEnabled();
const fake = (page: Page) => page.evaluate(() => (window as unknown as StandIn).fake);

/** An error in the console. In Firefox its text has no message. */
const consoleError = (page: Page, message: string) =>
  page.waitForEvent(
    'console',
    async (entry) =>
      entry.type() === 'error' && (await entry.args()[0]?.evaluate((error: Error) => error.message)) === message
  );

/** Errors that nobody has caught, for example rejected promises. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('the buttons load PayPal when they come near', async ({ page }) => {
  await page.goto('/paypalV5?below');
  await expect(box(page)).toBeAttached();
  await page.waitForTimeout(300);
  await expect(scripts(page)).toHaveCount(0);

  await box(page).scrollIntoViewIfNeeded();
  await expect(paypal(page)).toBeVisible();
  await expect(scripts(page)).toHaveCount(1);
  await expect(scripts(page)).toHaveAttribute(
    'src',
    'https://www.sandbox.paypal.com/sdk/js?client-id=test&components=buttons%2Cmarks&currency=USD'
  );
  await expect(scripts(page)).toHaveAttribute('data-csp-nonce', 'abc');
  expect(await scripts(page).evaluate((script) => (script as HTMLScriptElement).nonce)).toBe('abc');
  expect(await page.evaluate(() => 'paypal' in window)).toBe(false);
});

test('the visitor approves the payment, or closes PayPal', async ({ page }) => {
  await page.goto('/paypalV5');
  await paypal(page).click();
  await click(page, 'Approve');
  await expect(log(page)).toHaveText('first order paypal | first approved first visitor');

  await box(page).getByRole('button', { name: 'Card' }).click();
  await ordered(page);
  await click(page, 'Close');
  await expect(log(page)).toHaveText(/visitor \| first order card \| first canceled first$/);
});

test('an order that fails reaches `onError`', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalV5?noOrder');
  await paypal(page).click();
  await expect(log(page)).toHaveText('first order paypal | first error no order');
  await expect(windows(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('without `onError` the reason is in the console', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalV5?noOrder&noHandler');
  const message = consoleError(page, 'no order');
  await paypal(page).click();
  await message;
  expect(errors).toEqual([]);
});

test('options that PayPal does not accept reach `onError`', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalV5?badStyle');
  await expect(log(page)).toHaveText('first error Expected style.height to be between 25px and 55px');
  await click(page, 'Black');
  await expect(paypal(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test('a payment goes on when the page passes the same values again', async ({ page }) => {
  await page.goto('/paypalV5');
  await paypal(page).click();
  await ordered(page);
  await click(page, 'Same buttons');
  await click(page, 'Same settings');
  await click(page, 'More');
  await page.waitForTimeout(100);
  await expect(windows(page)).toHaveCount(1);
  await click(page, 'Approve');
  await expect(log(page)).toHaveText('first order paypal | first approved first visitor');
  expect((await fake(page)).drawn).toBe(1);
  expect((await fake(page)).updates.at(-1)).toEqual({ message: { amount: 15 } });
});

test('a payment keeps the functions of its click', async ({ page }) => {
  await page.goto('/paypalV5');
  await paypal(page).click();
  await ordered(page);
  await click(page, 'Other cart');
  await click(page, 'Approve');
  await expect(log(page)).toHaveText('first order paypal | first approved first visitor');
  await paypal(page).click();
  await click(page, 'Approve');
  await expect(log(page)).toHaveText(/second order paypal \| second approved second visitor$/);
  expect((await fake(page)).drawn).toBe(1);
});

test('other options draw the buttons anew and close the payment', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalV5');
  await paypal(page).click();
  await ordered(page);
  await click(page, 'Black');
  await expect(windows(page)).toHaveCount(0);
  await expect(page.locator('[data-color="black"]')).toBeVisible();
  await expect(page.locator('.paypal-buttons')).toHaveCount(1);
  await expect(log(page)).toHaveText('first order paypal');
  await expect(scripts(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('`forceReRender` draws the buttons anew when a value in it changes', async ({ page }) => {
  await page.goto('/paypalV5?force');
  await ready(page);
  await click(page, 'Same buttons');
  await click(page, 'More');
  await expect.poll(async () => (await fake(page)).drawn).toBe(2);
  await expect(page.locator('.paypal-buttons')).toHaveCount(1);
});

test('another currency leaves the payments of other buttons alone', async ({ page }) => {
  await page.goto('/paypalV5?second');
  await ready(page);
  await ready(page, '.other');
  await page.locator('.other').getByRole('button', { name: 'PayPal' }).click();
  await ordered(page);

  await click(page, 'Euro');
  await expect(scripts(page)).toHaveCount(3);
  await ready(page);
  await expect(windows(page)).toHaveCount(1);
  await expect(page.locator('.paypal-buttons')).toHaveCount(2);
  await click(page, 'Close');
  await expect(log(page)).toHaveText('other canceled');

  // It has been there before
  await click(page, 'Dollar');
  await ready(page);
  await expect(scripts(page)).toHaveCount(3);
  expect(new Set((await fake(page)).names).size).toBe(3);
});

test('with a name of the page, the former script is loaded again', async ({ page }) => {
  await page.goto('/paypalV5?pinned');
  await ready(page);
  await click(page, 'Euro');
  await expect.poll(async () => (await fake(page)).names).toEqual(['mine', 'mine']);
  await ready(page);
  await click(page, 'Dollar');
  await expect.poll(async () => (await fake(page)).names).toEqual(['mine', 'mine', 'mine']);
  await ready(page);
  await paypal(page).click();
  await click(page, 'Approve');
  await expect(log(page)).toHaveText(/approved/);
});

test('with a name of the page, a slow script does not take away the buttons of the next one', async ({ page }) => {
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route(/currency=USD/, async (route) => {
    await held;
    await route.fallback();
  });
  const slow = page.waitForRequest(/currency=USD/);
  let euro = false;
  page.on('request', (request) => (euro ||= request.url().includes('currency=EUR')));
  await page.goto('/paypalV5?pinned&status');
  await slow;
  await click(page, 'Euro');
  await page.waitForTimeout(300);
  expect(euro).toBe(false);
  answer();
  await expect.poll(async () => (await fake(page))?.names.length).toBe(2);
  await readyIn(page, 'EUR');
  await page.waitForTimeout(300);
  await expect(page.locator('.paypal-buttons')).toHaveCount(1);
  await expect(page.locator('#status')).toHaveText('isResolved resolved EUR function');
});

test('with a name of the page, the former PayPal does not count for a script that does not run', async ({ page }) => {
  await page.route(/currency=EUR/, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto('/paypalV5?pinned&status');
  await ready(page);
  await click(page, 'Euro');
  await expect(page.locator('#status')).toHaveText('isRejected rejected EUR undefined');
  await expect(log(page)).toHaveText('first error svelte-third-parties: PayPal did not run');
});

test('the client ID can come later', async ({ page }) => {
  await page.goto('/paypalV5?later');
  await expect(paypal(page)).toBeVisible();
  await expect(scripts(page)).toHaveCount(1);
});

test('without a client ID the buttons of the former one go away', async ({ page }) => {
  await page.goto('/paypalV5?status');
  await paypal(page).click();
  await ordered(page);
  await click(page, 'No client');
  await expect(windows(page)).toHaveCount(0);
  await expect(page.locator('.paypal-buttons')).toHaveCount(0);
  await expect(page.locator('#status')).toHaveText('isPending pending USD undefined');
});

test('the page is disabled until the form is valid', async ({ page }) => {
  await page.goto('/paypalV5?form');
  await ready(page);
  await paypal(page).click();
  await page.waitForTimeout(100);
  await expect(log(page)).toBeEmpty();
  await click(page, 'Valid');
  await paypal(page).click();
  await expect(log(page)).toHaveText('first order paypal');
});

test('`disabled` works before PayPal takes it, and can change', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalV5?disabled');
  await paypal(page).click();
  await ready(page);
  await paypal(page).click();
  await expect(box(page)).toHaveCSS('opacity', '0.38');
  await expect(box(page)).toHaveClass(/paypal-buttons-disabled/);
  await expect(log(page)).toBeEmpty();

  await click(page, 'Disable');
  await expect(box(page)).toHaveCSS('opacity', '1');
  await paypal(page).click();
  await expect(log(page)).toHaveText('first order paypal');
  await click(page, 'Disable');
  await click(page, 'Toggle');
  await page.waitForTimeout(100);
  expect(errors).toEqual([]);
});

test('`onClick` of the page can refuse the payment', async ({ page }) => {
  await page.goto('/paypalV5?invalid');
  await paypal(page).click();
  await page.waitForTimeout(100);
  await expect(log(page)).toBeEmpty();
  await expect(windows(page)).toHaveCount(0);
});

test('the children are there when the visitor cannot use the button', async ({ page }) => {
  await page.goto('/paypalV5?venmo');
  await expect(page.locator('#instead')).toBeVisible();
  await expect(box(page)).toBeHidden();
});

test('nothing stays when the component goes away', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalV5?slow');
  await paypal(page).click();
  await expect(windows(page)).toHaveCount(1);
  await click(page, 'Toggle');
  await expect(windows(page)).toHaveCount(0);
  await click(page, 'Answer');
  // Also while PayPal is drawing
  await click(page, 'Toggle');
  await expect(page.locator('.paypal-buttons')).toBeAttached();
  await click(page, 'Toggle');
  await page.waitForTimeout(200);
  await expect(log(page)).toHaveText('first order paypal');
  expect(errors).toEqual([]);
});

test('a script that fails reaches `onError` once, and the next buttons load it again', async ({ page }) => {
  const errors = watchErrors(page);
  let status = 400;
  await page.route(/paypal\.com\/sdk\/js/, (route) => (status === 400 ? route.fulfill({ status }) : route.fallback()));
  const failed =
    'first error svelte-third-parties: PayPal has failed to load. It refuses options that are wrong as well';
  await page.goto('/paypalV5?status');
  await expect(log(page)).toHaveText(failed);
  await expect(page.locator('#status')).toHaveText('isRejected rejected USD undefined');
  await expect(page.locator('#message')).toHaveText(/PayPal has failed to load/);
  // `usePayPalScriptReducer` asks for PayPal as well, some time later
  await page.waitForTimeout(500);
  await expect(log(page)).toHaveText(failed);

  // With the same provider, with the hook, and with another provider
  await click(page, 'Toggle buttons');
  await click(page, 'Toggle buttons');
  await expect(log(page)).toHaveText(`${failed} | ${failed}`);
  await click(page, 'Load');
  await expect(log(page)).toHaveText(`${failed} | ${failed} | ${failed}`);
  status = 200;
  await click(page, 'Toggle');
  await click(page, 'Toggle');
  await expect(paypal(page)).toBeVisible();
  await expect(log(page)).toHaveText(`${failed} | ${failed} | ${failed}`);
  expect(errors).toEqual([]);
});

test('a script without the part for the buttons reaches `onError`', async ({ page }) => {
  await page.route(/paypal\.com\/sdk\/js/, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'window[document.currentScript.dataset.namespace] = { version: "5" }'
    })
  );
  await page.goto('/paypalV5');
  await expect(log(page)).toHaveText(/^first error .*"buttons".*components/);
});

test('`usePayPalScriptReducer` loads PayPal also when the page waits for it with the buttons', async ({ page }) => {
  await page.goto('/paypalV5?status&noButtons');
  await expect(page.locator('#gated')).toBeVisible();
  await expect(page.locator('#status')).toHaveText('isResolved resolved USD function');
});

test('`deferLoading` waits for the page', async ({ page }) => {
  await page.goto('/paypalV5?status&defer');
  await page.waitForTimeout(300);
  await expect(page.locator('#status')).toHaveText('isInitial initial USD undefined');
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Load');
  await expect(paypal(page)).toBeVisible();
  await expect(page.locator('#status')).toHaveText('isResolved resolved USD function');

  await page.goto('/paypalV5?defer');
  await click(page, 'Do not defer');
  await expect(paypal(page)).toBeVisible();
});

test('`resetOptions` and the `options` prop change the currency, and the last one counts', async ({ page }) => {
  await page.goto('/paypalV5?status');
  await ready(page);
  const last = () => scripts(page).last();
  await click(page, 'Yen');
  await expect(last()).toHaveAttribute('src', /currency=JPY/);
  await ready(page);
  await click(page, 'Same settings');
  await expect(page.locator('#status')).toHaveText('isResolved resolved JPY function');
  await click(page, 'Euro');
  await expect(last()).toHaveAttribute('src', /currency=EUR/);
  await expect(page.locator('#status')).toHaveText('isResolved resolved EUR function');
  await click(page, 'Yen');
  await expect(page.locator('#status')).toHaveText('isResolved resolved JPY function');
  await ready(page);
  await expect(scripts(page)).toHaveCount(3);
});

test('the last of two changes in one step counts', async ({ page }) => {
  const both = (...names: string[]) =>
    page.evaluate((names) => {
      const buttons = [...document.querySelectorAll('button')];
      for (const name of names) buttons.find((button) => button.textContent === name)!.click();
    }, names);
  await page.goto('/paypalV5?status');
  await ready(page);
  await both('Euro', 'Yen');
  await expect(page.locator('#status')).toHaveText('isResolved resolved JPY function');
  await readyIn(page, 'JPY');
  await both('Yen', 'Dollar');
  await expect(page.locator('#status')).toHaveText('isResolved resolved USD function');
  await readyIn(page, 'USD');
});
