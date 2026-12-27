import type { Page } from '@playwright/test';
import { consoleError, expect, test } from './fixtures';

interface FakeElement {
  type: string;
  options: object;
  updates: object[];
  events: string[];
  destroyed: boolean;
}

interface StandIn {
  held?: Promise<void>;
  fake: {
    keys: string[];
    groups: { options: object; updates: object[]; elements: FakeElement[] }[];
    payments: { clientSecret: string }[];
  };
}

/** Behaves as the real one was measured to do. */
const api = `(() => {
  const fake = (window.fake = { keys: [], groups: [], payments: [] });
  const later = (run) => setTimeout(run, 20);
  const parts = ['cardNumber', 'cardExpiry', 'cardCvc'];
  const types = ['address', 'card', 'contactDetails', 'expressCheckout', 'iban', 'linkAuthentication', 'payment', 'paymentMethodMessaging', ...parts];
  const rivals = [...parts.map((part) => ['card', part]), ['contactDetails', 'linkAuthentication']];

  function checkAmount({ amount }) {
    if (amount !== undefined && typeof amount !== 'number') throw new Error("amount should be a positive amount in the currency's subunit");
  }

  function createElements(options = {}) {
    checkAmount(options);
    if (options.clientSecret && !options.clientSecret.includes('_secret_')) throw new Error('clientSecret should be a client secret.');
    const group = { options: { ...options }, updates: [], elements: [] };
    const existing = new Map();
    const former = new Set();
    fake.groups.push(group);
    return {
      update(options) {
        checkAmount(options);
        group.updates.push({ ...options });
      },
      getElement(component) {
        const type = typeof component === 'string' ? component : component?.__elementType;
        if (!types.includes(type)) throw new Error('A valid Element name must be provided.');
        return existing.get(type) ?? null;
      },
      async submit() {
        const input = existing.get('payment')?.box.querySelector('input');
        return input?.value ? {} : { error: { message: 'Your card number is incomplete.' } };
      },
      create(type, options = {}) {
        if (existing.has(type)) throw new Error('Can only create one Element of type ' + type + '.');
        for (const pair of rivals) {
          const other = pair.includes(type) && pair.find((name) => name !== type);
          if (existing.has(other)) throw new Error('Cannot create an Element of type ' + type + ' after an Element of type ' + other + ' has already been created.');
        }
        if (type === 'address' && !options.mode) throw new Error('mode should be shipping or mode should be billing.');
        const entry = { type, options: { ...options }, updates: [], events: [], destroyed: false };
        const listeners = [];
        group.elements.push(entry);
        const emit = (name, event) => listeners.filter(([type]) => type === name).forEach(([, run]) => run({ elementType: type, ...event }));
        const check = () => {
          if (entry.destroyed) throw new Error('This Element has already been destroyed. Please create a new one.');
        };
        const element = {
          on(name, run) {
            listeners.push([name, run]);
            entry.events.push(name);
          },
          off(name, run) {
            const index = listeners.findIndex((entry) => entry[0] === name && entry[1] === run);
            if (index < 0) return;
            listeners.splice(index, 1);
            entry.events.splice(index, 1);
          },
          focus() {
            check();
            element.box.querySelector('input').focus();
          },
          update(options) {
            check();
            entry.updates.push({ ...options });
          },
          mount(box) {
            check();
            if (element.box) throw new Error('This Element is already mounted.');
            element.box = box;
            box.classList.add('StripeElement');
            const input = document.createElement('input');
            input.ariaLabel = type;
            input.oninput = () => emit('change', { complete: input.value.length > 3 });
            input.onfocus = () => emit('focus');
            box.append(input);
            later(() => {
              if (!entry.destroyed) emit('ready', type === 'expressCheckout' ? { availablePaymentMethods: { link: true } } : {});
            });
          },
          destroy() {
            check();
            entry.destroyed = true;
            existing.delete(type);
            element.box?.replaceChildren();
          }
        };
        existing.set(type, element);
        return element;
      }
    };
  }

  window.Stripe = (key) => {
    fake.keys.push(key);
    return {
      elements: createElements,
      _registerWrapper() {},
      async confirmPayment({ clientSecret, elements }) {
        fake.payments.push({ clientSecret });
        return elements.getElement('payment') ? { paymentIntent: { status: 'succeeded' } } : { error: { message: 'no element' } };
      }
    };
  };
  window.Stripe.version = 'endive';
})();`;

let held: Promise<void> | undefined;

test.beforeEach(async ({ page }) => {
  held = undefined;
  await page.route('https://js.stripe.com/**', async (route) => {
    await held;
    await route.fulfill({ contentType: 'text/javascript', body: api });
  });
});

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const log = (page: Page) => page.locator('output');
const fake = (page: Page) => page.evaluate(() => (window as unknown as StandIn).fake);
const groups = async (page: Page) => (await fake(page)).groups;
const updates = async (page: Page) => (await groups(page)).at(-1)?.updates;
const elements = async (page: Page) => (await groups(page)).flatMap((group) => group.elements);

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('takes a payment with the hooks', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/stripe');
  await expect(log(page)).toHaveText('ready: true');
  await expect(page.getByText('loaded')).toBeVisible();
  await expect(page.locator('#payment')).toHaveClass(/fields.*StripeElement/);

  await click(page, 'Pay');
  await expect(log(page)).toContainText('refused: Your card number is incomplete.');
  await field(page, 'payment').fill('4242');
  await click(page, 'Pay');
  await expect(log(page)).toContainText('paid');

  const { keys, groups: made, payments } = await fake(page);
  expect(keys).toEqual(['pk_test_first']);
  expect(payments).toEqual([{ clientSecret: 'pi_1_secret_1' }]);
  expect(made).toHaveLength(1);
  expect(made[0]).toMatchObject({ options: { mode: 'payment', amount: 1000, currency: 'usd' }, updates: [] });
  expect(made[0].elements).toMatchObject([{ type: 'payment', options: { layout: 'tabs' }, updates: [] }]);
  expect(errors).toEqual([]);
});

test('renders the form on the server', async ({ request }) => {
  const html = await (await request.get('/stripe')).text();
  expect(html).toContain('id="payment"');
  expect(html).toContain('Pay</button>');
  expect(html).toContain('loading');
});

test('sends only the options that have changed', async ({ page }) => {
  await page.goto('/stripe');
  await expect(log(page)).toHaveText('ready: true');

  await click(page, 'Same options');
  await click(page, 'Double');
  await expect.poll(() => updates(page)).toEqual([{ amount: 2000 }]);
  await click(page, 'Accordion');
  await expect.poll(async () => (await elements(page))[0].updates).toEqual([{ layout: 'accordion' }]);
  expect(await elements(page)).toHaveLength(1);
});

test('reports options that Stripe refuses, and sends the rest with the next change', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/stripe');
  await expect(log(page)).toHaveText('ready: true');

  await click(page, 'Wrong amount');
  await expect(log(page)).toContainText('error: amount should be a positive amount');
  await click(page, 'Double');
  await expect.poll(() => updates(page)).toEqual([{ amount: 2000, currency: 'eur' }]);
  await expect(field(page, 'payment')).toBeVisible();
  expect(errors).toEqual([]);
});

test('draws the fields again for another payment', async ({ page }) => {
  await page.goto('/stripe');
  await field(page, 'payment').fill('4242');
  await click(page, 'With secret');
  await expect(field(page, 'payment')).toHaveValue('');
  await expect.poll(() => elements(page)).toMatchObject([{ destroyed: true }, { destroyed: false }]);
  const made = await groups(page);
  expect(made[0].updates).toEqual([]);
  expect(made[1].options).toEqual({ clientSecret: 'pi_1_secret_1' });
});

test('shows no fields of the former payment when Stripe refuses the new one', async ({ page }) => {
  await page.goto('/stripe');
  await field(page, 'payment').fill('4242');
  await click(page, 'Wrong secret');
  await expect(log(page)).toContainText('error: clientSecret should be a client secret.');
  await expect(field(page, 'payment')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Pay', exact: true })).toBeDisabled();

  await click(page, 'With secret');
  await expect(field(page, 'payment')).toHaveValue('');
});

test('draws the fields again for another account', async ({ page }) => {
  await page.goto('/stripe');
  await field(page, 'payment').fill('4242');
  await click(page, 'Other shop');
  await expect(field(page, 'payment')).toHaveValue('');
  const { keys, groups: made } = await fake(page);
  expect(keys).toEqual(['pk_test_first', 'pk_test_second']);
  expect(made).toHaveLength(2);
});

test('calls the handlers of the latest props, and only listens to what the page wants', async ({ page }) => {
  await page.goto('/stripe');
  await expect(log(page)).toHaveText('ready: true');
  const events = async () => (await elements(page))[0].events.toSorted();
  expect(await events()).toEqual(['change', 'ready']);

  await field(page, 'payment').fill('4');
  await click(page, 'Other handler');
  await field(page, 'payment').fill('4242');
  await expect(log(page)).toHaveText(/first: false\nsecond: true/);
  expect(await events()).toEqual(['change', 'ready']);

  await click(page, 'Listen');
  await expect.poll(events).toEqual(['change', 'focus', 'ready']);
  await field(page, 'payment').focus();
  await expect(log(page)).toContainText('focus');
  await click(page, 'Listen');
  await expect.poll(events).toEqual(['change', 'ready']);
});

test('waits until the former element is gone', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/stripe');
  await field(page, 'payment').fill('4242');
  await click(page, 'Next turn');
  await expect(page.locator('#payment')).toHaveCount(2);
  await expect(page.locator('#payment')).toHaveCount(1);
  await expect(field(page, 'payment')).toHaveValue('');
  await expect(log(page)).not.toContainText('error');
  expect(errors).toEqual([]);
});

test('puts the parts of a card in place of the card', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/stripe?cards');
  await expect(field(page, 'card')).toBeFocused();
  await click(page, 'Find card');
  await expect(log(page)).toHaveText('same card');
  await click(page, 'Split');
  for (const name of ['cardNumber', 'cardExpiry', 'cardCvc']) await expect(field(page, name)).toBeVisible();
  await expect(field(page, 'card')).toHaveCount(0);
  await click(page, 'Find card');
  await expect(log(page)).toHaveText('same card\nno card');
  expect(errors).toEqual([]);
});

test('has the other elements', async ({ page }) => {
  await page.goto('/stripe?others');
  await expect(log(page)).toContainText('link: true');
  await expect(log(page)).toContainText('error: mode should be shipping');
  await click(page, 'Shipping');
  await expect(field(page, 'address')).toBeVisible();
  for (const type of ['expressCheckout', 'iban', 'linkAuthentication', 'paymentMethodMessaging']) {
    await expect(field(page, type)).toBeVisible();
  }
  await click(page, 'Split');
  await expect(field(page, 'contactDetails')).toBeVisible();
  await expect(log(page)).toHaveText(/^error[^\n]*\nlink: true$|^link: true\nerror[^\n]*$/);
});

test('leaves the page and comes back', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/stripe');
  await expect(log(page)).toHaveText('ready: true');
  await click(page, 'Toggle');
  await expect.poll(async () => (await elements(page))[0].destroyed).toBe(true);
  await click(page, 'Toggle');
  await expect(field(page, 'payment')).toBeVisible();
  expect(errors).toEqual([]);
});

test('makes nothing when the visitor leaves before Stripe has loaded', async ({ page }) => {
  const errors = watchErrors(page);
  let release = () => {};
  held = new Promise((resolve) => (release = resolve));
  await page.goto('/stripe', { waitUntil: 'commit' });
  await expect(page.getByRole('button', { name: 'Pay' })).toBeDisabled();
  await click(page, 'Toggle');
  await expect(page.locator('#payment')).toHaveCount(0);
  release();
  await page.waitForFunction(() => (window as unknown as StandIn).fake?.keys.length);
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(await groups(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('reports that Stripe does not load', async ({ page }) => {
  const errors = watchErrors(page);
  await page.route('https://js.stripe.com/**', (route) => route.abort());
  await page.goto('/stripe');
  await expect(log(page)).toHaveText(/^error: Failed to load Stripe\.js/);
  await expect(page.getByRole('button', { name: 'Pay' })).toBeDisabled();
  expect(errors).toEqual([]);
});

test('writes errors to the console without a handler', async ({ page }) => {
  const errors = watchErrors(page);
  await page.route('https://js.stripe.com/**', (route) => route.abort());
  const message = consoleError(page, /^Failed to load Stripe\.js/);
  await page.goto('/stripe?silent');
  await message;
  expect(errors).toEqual([]);
});
