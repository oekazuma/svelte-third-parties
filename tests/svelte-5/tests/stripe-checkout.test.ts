import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

interface FakeSession {
  secret: string;
  options: object;
  updates: object[];
  elements: { type: string; options?: object; destroyed: boolean }[];
}

interface StandIn {
  fake: {
    sessions: FakeSession[];
    pages: { secret: string; destroyed: boolean; mounts: number }[];
    handlers: string[][];
  };
  completeCheckout: () => void;
  changeFormer: () => void;
}

/** Behaves as the real one was measured to do. */
const api = `(() => {
  const fake = (window.fake = { sessions: [], pages: [], handlers: [] });
  const later = (value) => new Promise((resolve) => setTimeout(resolve, 20, value));
  const names = ['Payment', 'BillingAddress', 'ShippingAddress', 'ExpressCheckout', 'CurrencySelector', 'ContactDetails', 'TaxId'];
  const isSecret = (secret) => /^cs_.*_secret_/.test(secret);

  function initCheckoutElementsSdk({ clientSecret, ...options }) {
    const entry = { secret: '', options, updates: [], elements: [] };
    fake.sessions.push(entry);
    const existing = new Map();
    const listeners = [];
    let quantity = 1;
    let status = { type: 'open' };
    const getSession = () => ({ status, lineItems: [{ id: 'li_1', quantity }], total: { total: { amount: '$' + quantity * 10 + '.00' } } });
    const change = () => listeners.forEach((run) => run(getSession()));
    window.changeFormer ??= change;
    const sdk = {
      changeAppearance: (appearance) => void entry.updates.push({ appearance }),
      loadFonts: (fonts) => void entry.updates.push({ fonts }),
      on: (name, run) => void listeners.push(run),
      async loadActions() {
        try {
          entry.secret = await clientSecret;
        } catch (error) {
          return { type: 'error', error: { message: error.message, code: null } };
        }
        await later();
        if (!isSecret(entry.secret)) throw new Error('Invalid client secret.');
        if (entry.secret.startsWith('cs_paid')) return { type: 'error', error: { message: 'The checkout session is no longer active.', code: null } };
        return {
          type: 'success',
          actions: {
            getSession,
            async updateLineItemQuantity(args) {
              quantity = args.quantity;
              change();
              return { type: 'success', session: getSession() };
            },
            async confirm() {
              if (!existing.get('Payment')?.box.querySelector('input').value) return { type: 'error', error: { message: 'Your card number is incomplete.', code: null } };
              status = { type: 'complete', paymentStatus: 'paid' };
              change();
              return { type: 'success', session: getSession() };
            }
          }
        };
      }
    };
    for (const name of names) {
      sdk['get' + name + 'Element'] = () => existing.get(name) ?? null;
      sdk['create' + name + 'Element'] = (options) => {
        if (existing.has(name)) throw new Error('You cannot create multiple instances of the ' + name + ' Element.');
        const made = { type: name, options, destroyed: false };
        entry.elements.push(made);
        const ready = [];
        const element = {
          on: (event, run) => void (event === 'ready' && ready.push(run)),
          off() {},
          focus() {},
          update() {},
          mount(box) {
            element.box = box;
            const input = document.createElement('input');
            input.ariaLabel = name;
            box.append(input);
            later().then(() => made.destroyed || ready.forEach((run) => run({ availablePaymentMethods: { link: true } })));
          },
          destroy() {
            if (made.destroyed) throw new Error('This Element has already been destroyed.');
            made.destroyed = true;
            existing.delete(name);
            element.box?.replaceChildren();
          }
        };
        existing.set(name, element);
        return element;
      };
    }
    return sdk;
  }

  let occupied = false;

  async function createEmbeddedCheckoutPage({ clientSecret, fetchClientSecret, ...handlers }) {
    if (occupied) throw new Error('You cannot have multiple Embedded Checkout objects.');
    if (fetchClientSecret === null || clientSecret === null) throw new Error('Invalid value for initEmbeddedCheckout(options)');
    if (clientSecret !== undefined && !isSecret(clientSecret)) throw new Error('Unable to parse client secret.');
    occupied = true;
    const entry = { secret: clientSecret, destroyed: false, mounts: 0 };
    fake.pages.push(entry);
    fake.handlers.push(Object.keys(handlers));
    await later();
    // The real one does not wait for it either, and throws its error outside of any call
    fetchClientSecret?.().then((secret) => (entry.secret = secret));
    const check = () => {
      if (entry.destroyed) throw new Error("This Embedded Checkout instance has been destroyed and can't be used anymore.");
    };
    let frame;
    window.completeCheckout = () => handlers.onComplete?.();
    return {
      mount(box) {
        check();
        if (frame) throw new Error('Embedded Checkout is already mounted.');
        entry.mounts++;
        frame = document.createElement('input');
        frame.ariaLabel = 'checkout page';
        box.append(frame);
      },
      unmount() {
        check();
        frame?.remove();
        frame = undefined;
      },
      destroy() {
        check();
        frame?.remove();
        entry.destroyed = true;
        occupied = false;
      }
    };
  }

  window.Stripe = () => ({ initCheckoutElementsSdk, createEmbeddedCheckoutPage, _registerWrapper() {} });
  window.Stripe.version = 'endive';
})();`;

let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://js.stripe.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: api }));
});

test.afterEach(() => expect(errors).toEqual([]));

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const log = (page: Page) => page.locator('output');
const fake = (page: Page) => page.evaluate(() => (window as unknown as StandIn).fake);
const sessions = async (page: Page) => (await fake(page)).sessions;
const pages = async (page: Page) => (await fake(page)).pages;

test.describe('elements of a Checkout Session', () => {
  test('takes a payment with the hook', async ({ page }) => {
    await page.goto('/stripeCheckout');
    await expect(page.getByText('total: $10.00')).toBeVisible();
    await expect(page.getByText('snippet: success')).toBeVisible();
    await expect(log(page)).toHaveText('ready: function');
    await expect(page.locator('#payment')).toHaveClass(/fields/);

    await click(page, 'One more');
    await expect(page.getByText('total: $20.00')).toBeVisible();
    await click(page, 'Pay');
    await expect(log(page)).toContainText('refused: Your card number is incomplete.');
    await field(page, 'Payment').fill('4242');
    await click(page, 'Pay');
    await expect(log(page)).toContainText('paid: complete');

    expect(await sessions(page)).toMatchObject([
      {
        secret: 'cs_1_secret_1',
        options: { adaptivePricing: { allowed: true } },
        updates: [],
        elements: [{ type: 'Payment', options: { layout: 'tabs' }, destroyed: false }]
      }
    ]);
  });

  test('renders the fields on the server', async ({ request }) => {
    const html = await (await request.get('/stripeCheckout')).text();
    expect(html).toContain('id="payment"');
    expect(html).toContain('snippet: loading');
  });

  test('has the other elements', async ({ page }) => {
    await page.goto('/stripeCheckout?others');
    const names = [
      'BillingAddress',
      'ShippingAddress',
      'ContactDetails',
      'CurrencySelector',
      'TaxId',
      'ExpressCheckout'
    ];
    for (const name of names) await expect(field(page, name)).toBeVisible();
    await expect(log(page)).toContainText('link: true');
    await expect(log(page)).not.toContainText('error');
    expect((await sessions(page))[0].elements).toContainEqual({
      type: 'BillingAddress',
      options: { display: { name: 'split' } },
      destroyed: false
    });
  });

  test('waits for the session', async ({ page }) => {
    await page.goto('/stripeCheckout?waits');
    await expect(page.getByText('loading', { exact: true })).toBeVisible();
    await page.waitForFunction(() => 'fake' in window);
    expect(await sessions(page)).toEqual([]);
    await click(page, 'Session of a promise');
    await expect(page.getByText('total: $10.00')).toBeVisible();
    expect(await sessions(page)).toMatchObject([{ secret: 'cs_3_secret_3' }]);
  });

  test('draws the fields again for another session', async ({ page }) => {
    await page.goto('/stripeCheckout');
    await field(page, 'Payment').fill('4242');
    await click(page, 'One more');
    await expect(page.getByText('total: $20.00')).toBeVisible();
    await click(page, 'Other session');
    await expect(page.getByText('total: $10.00')).toBeVisible();
    await expect(field(page, 'Payment')).toHaveValue('');

    // An answer for the former session that comes late
    await page.evaluate(() => (window as unknown as StandIn).changeFormer());
    await expect(page.getByText('total: $10.00')).toBeVisible();
    expect(await sessions(page)).toMatchObject([
      { elements: [{ destroyed: true }] },
      { elements: [{ destroyed: false }] }
    ]);
  });

  test('sends only the looks that have changed', async ({ page }) => {
    await page.goto('/stripeCheckout');
    await expect(page.getByText('total: $10.00')).toBeVisible();
    await click(page, 'Same options');
    await click(page, 'Night');
    await click(page, 'Fonts');
    await expect
      .poll(async () => (await sessions(page))[0].updates)
      .toEqual([{ appearance: { theme: 'night' } }, { fonts: [{ cssSrc: 'https://example.com/a.css' }] }]);
    expect(await sessions(page)).toHaveLength(1);
  });

  for (const [button, message] of [
    ['Wrong secret', 'Invalid client secret.'],
    ['Paid session', 'The checkout session is no longer active.'],
    ['No session', 'no session']
  ]) {
    test(`reports a session that does not work: ${button}`, async ({ page }) => {
      await page.goto('/stripeCheckout');
      await expect(page.getByText('total: $10.00')).toBeVisible();
      await click(page, button);
      await expect(page.getByText(`failed: ${message}`)).toBeVisible();
      await expect(log(page)).toContainText(`error: ${message}`);
      await expect(page.getByRole('button', { name: 'Pay' })).toBeDisabled();

      await click(page, 'Other session');
      await expect(page.getByText('total: $10.00')).toBeVisible();
    });
  }

  test('reports a session that fails before Stripe has loaded', async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('https://js.stripe.com/**', async (route) => {
      await held;
      await route.fallback();
    });
    await page.goto('/stripeCheckout?waits', { waitUntil: 'commit' });
    await click(page, 'No session');
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 50)));
    release();
    await expect(page.getByText('failed: no session')).toBeVisible();
  });

  test('reports that Stripe does not load', async ({ page }) => {
    await page.route('https://js.stripe.com/**', (route) => route.abort());
    await page.goto('/stripeCheckout');
    await expect(page.getByText(/^failed: Failed to load Stripe\.js/)).toBeVisible();
    await expect(log(page)).toHaveText(/^error: Failed to load Stripe\.js/);
  });

  test('waits until the former element is gone', async ({ page }) => {
    await page.goto('/stripeCheckout');
    await field(page, 'Payment').fill('4242');
    await click(page, 'Next turn');
    await expect(page.locator('#payment')).toHaveCount(2);
    await expect(page.locator('#payment')).toHaveCount(1);
    await expect(field(page, 'Payment')).toHaveValue('');
    await expect(log(page)).not.toContainText('error');
  });

  test('leaves the page and comes back', async ({ page }) => {
    await page.goto('/stripeCheckout');
    await expect(page.getByText('total: $10.00')).toBeVisible();
    await click(page, 'Toggle');
    await expect.poll(async () => (await sessions(page))[0].elements[0].destroyed).toBe(true);
    await click(page, 'Toggle');
    await expect(page.getByText('total: $10.00')).toBeVisible();
    await expect(field(page, 'Payment')).toBeVisible();
  });
});

test.describe('embedded page', () => {
  const checkout = (page: Page) => field(page, 'checkout page');

  test('shows the page and calls the latest handler', async ({ page }) => {
    await page.goto('/stripeEmbedded');
    await expect(checkout(page)).toBeVisible();
    await expect(page.locator('#checkout')).toHaveClass('page');
    await click(page, 'Other handler');
    await page.evaluate(() => (window as unknown as StandIn).completeCheckout());
    await expect(log(page)).toHaveText('second: complete');
    const { pages, handlers } = await fake(page);
    expect(pages).toEqual([{ secret: 'cs_1_secret_1', destroyed: false, mounts: 1 }]);
    expect(handlers).toEqual([['onComplete']]);
  });

  test('renders its place on the server', async ({ request }) => {
    expect(await (await request.get('/stripeEmbedded')).text()).toContain('id="checkout"');
  });

  test('takes turns with the former page', async ({ page }) => {
    await page.goto('/stripeEmbedded');
    await expect(checkout(page)).toBeVisible();
    await click(page, 'Next turn');
    await expect(page.locator('#checkout')).toHaveCount(2);
    await expect(page.locator('#checkout')).toHaveCount(1);
    await expect(checkout(page)).toBeVisible();
    expect(await pages(page)).toMatchObject([{ destroyed: true }, { destroyed: false }]);
    await expect(log(page)).toBeEmpty();
  });

  test('comes back after the visitor has left at once', async ({ page }) => {
    await page.goto('/stripeEmbedded?waits');
    await page.waitForFunction(() => 'fake' in window);
    // Both in one step, before the first page is there
    await page.evaluate(async () => {
      const toggle = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Toggle')!;
      for (let i = 0; i < 3; i++) {
        toggle.click();
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
    });
    await expect(checkout(page)).toBeVisible();
    await expect(checkout(page)).toHaveCount(1);
    expect((await pages(page)).filter(({ destroyed }) => !destroyed)).toHaveLength(1);
    await expect(log(page)).toBeEmpty();
  });

  test('makes another page only for another session', async ({ page }) => {
    await page.goto('/stripeEmbedded');
    await expect(checkout(page)).toBeVisible();
    await click(page, 'Toggle inner');
    await expect(checkout(page)).toHaveCount(0);
    await click(page, 'Toggle inner');
    await expect(checkout(page)).toBeVisible();
    expect(await pages(page)).toMatchObject([{ destroyed: false, mounts: 2 }]);

    await click(page, 'Other session');
    await expect.poll(() => pages(page)).toMatchObject([{ destroyed: true }, { secret: 'cs_2_secret_2', mounts: 1 }]);
    await click(page, 'No secret');
    await expect(checkout(page)).toHaveCount(0);
    await click(page, 'Fetch');
    await expect(checkout(page)).toBeVisible();
    await expect.poll(async () => (await pages(page)).at(-1)?.secret).toBe('cs_3_secret_3');
    await click(page, 'Other handler');
    await click(page, 'Fetch');
    await expect(log(page)).toHaveText('asked');
    expect(await pages(page)).toHaveLength(3);
  });

  for (const [button, message] of [
    ['Wrong secret', 'Unable to parse client secret.'],
    ['Failing fetch', 'no session']
  ]) {
    test(`reports a session that does not work: ${button}`, async ({ page }) => {
      await page.goto('/stripeEmbedded');
      await expect(checkout(page)).toBeVisible();
      await click(page, button);
      await expect(log(page)).toHaveText(`error: ${message}`);
      await expect(checkout(page)).toHaveCount(0);
      await click(page, 'Other session');
      await expect.poll(async () => (await pages(page)).at(-1)?.secret).toBe('cs_2_secret_2');
      await expect(checkout(page)).toBeVisible();
      await expect(log(page)).toHaveText(`error: ${message}`);
    });
  }
});
