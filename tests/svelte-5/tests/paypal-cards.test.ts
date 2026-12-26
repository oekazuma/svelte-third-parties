import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

interface StandIn {
  answer(state: string): void;
  fake: {
    instances: Record<string, unknown>[];
    sessions: { kind: string; fields: Record<string, unknown>[]; updates: object[] }[];
    submits: unknown[][];
    finds: (object | null)[];
  };
}

/** Behaves as the real one was measured to do. A field of PayPal is an iframe, which starts anew when it moves. */
const api = `(() => {
  const fake = (window.fake = { instances: [], sessions: [], submits: [], finds: [] });
  customElements.define('paypal-hosted-card-field', class extends HTMLElement {
    connectedCallback() {
      this.starts = (this.starts ?? 0) + 1;
      const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
      root.innerHTML = '<style>:host { display: inline-block; height: 100%; width: 100% }</style><input>';
      const input = root.querySelector('input');
      input.placeholder = this.options.placeholder ?? '';
      input.ariaLabel = this.options.type;
      input.oninput = () => this.emit('change');
      setTimeout(() => {
        if (!this.fields.has('number')) throw new Error('Card number or form not found.');
      });
    }
  });

  const session = (kind) => () => {
    if (kind === 'save' && !fake.instances.at(-1).clientToken) {
      throw new Error('clientToken is required for this feature: createCardFieldsSavePaymentSession');
    }
    const fields = new Map();
    const listeners = [];
    const entry = { kind, fields: [], updates: [] };
    fake.sessions.push(entry);
    let destroyed = false;
    let calls = 0;
    const check = () => {
      if (destroyed) throw new Error('Card Fields session has been destroyed');
    };
    return {
      createCardFieldsComponent(options) {
        check();
        if (fields.has(options.type)) throw new Error('Cannot create duplicate card field. Type: ' + options.type);
        const field = Object.assign(document.createElement('paypal-hosted-card-field'), {
          options,
          fields,
          emit: (name) => listeners.filter(([type]) => type === name).forEach(([, run]) => run({ sender: options.type, data: {} }))
        });
        fields.set(options.type, field);
        entry.fields.push(options);
        return field;
      },
      async on(name, run) {
        listeners.push([name, run]);
      },
      update(options) {
        if (options.amount && !/^\\d+(\\.\\d{1,2})?$/.test(options.amount.value)) throw new Error('Invalid amount format');
        entry.updates.push(options);
      },
      destroy() {
        destroyed = true;
        for (const field of fields.values()) field.remove();
        fields.clear();
      },
      async submit(id, options) {
        check();
        fake.submits.push([id, options]);
        const number = fields.get('number');
        if (number?.isConnected && !number.shadowRoot.querySelector('input').value) {
          throw new Error('CardFields form submit failed: "Invalid card data: card number field is empty or invalid"');
        }
        const call = ++calls;
        const starts = number?.starts;
        return new Promise((resolve) => {
          const answer = window.answer;
          window.answer = (state) => {
            answer?.(state);
            // Silent for a former call, and without the fields that have sent it
            if (call !== calls || destroyed || !number?.isConnected || number.starts !== starts) return;
            resolve({ data: { [kind === 'save' ? 'vaultSetupToken' : 'orderId']: id }, state });
          };
        });
      }
    };
  };

  const output = (names) => ({ isEligible: (name) => names.includes(name), getDetails: () => ({}) });

  window[document.currentScript.dataset.namespace] = {
    version: '6.74.0',
    async createInstance(options) {
      await window.held;
      if (window.refuses) throw new Error('no such locale');
      fake.instances.push(options);
      return {
        ...(options.components.includes('card-fields') && {
          createCardFieldsOneTimePaymentSession: session('pay'),
          createCardFieldsSavePaymentSession: session('save')
        }),
        async findEligibleMethods(payload) {
          fake.finds.push(payload ?? null);
          await new Promise((resolve) => setTimeout(resolve, 50));
          if (window.offline) throw new Error('Failed to fetch');
          return output(payload?.currencyCode === 'XXX' ? [] : ['advanced_cards']);
        },
        hydrateEligibleMethods: (response) => output(Object.keys(response.eligible_methods))
      };
    }
  };
})();`;

test.beforeEach(async ({ page }) => {
  await page.route(/paypal\.com\/web-sdk\/v6\/core/, (route) =>
    route.fulfill({ contentType: 'text/javascript', body: api })
  );
});

const scripts = (page: Page) => page.locator('script[src*="paypal.com/web-sdk"]');
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const log = (page: Page) => page.locator('output');
const fake = (page: Page) => page.evaluate(() => (window as unknown as StandIn).fake);
const sessions = async (page: Page) => (await fake(page)).sessions.length;
const submits = async (page: Page) => (await fake(page)).submits.length;
const answer = (page: Page, state: string) =>
  page.evaluate((state) => (window as unknown as StandIn).answer(state), state);

/** Errors that nobody has caught, for example rejected promises. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Sends the card, and waits until PayPal has it. */
async function pay(page: Page) {
  const before = await submits(page);
  await click(page, 'Pay');
  await expect.poll(() => submits(page)).toBe(before + 1);
}

test('the fields load PayPal when they come near, and the page does not move', async ({ page }) => {
  await page.goto('/paypalCards?below');
  await expect(page.locator('#after')).toBeAttached();
  await page.waitForTimeout(300);
  await expect(scripts(page)).toHaveCount(0);

  const top = () =>
    page.locator('#after').evaluate((element) => Math.round(element.getBoundingClientRect().top + scrollY));
  const before = await top();
  await page.locator('#after').scrollIntoViewIfNeeded();
  await expect(field(page, 'name')).toHaveAttribute('placeholder', 'Name');
  await expect(field(page, 'number')).toHaveAttribute('placeholder', 'Number');
  await expect(field(page, 'expiry')).toBeVisible();
  expect(await top()).toBe(before);
  expect(await page.locator('.expiry').evaluate((element) => element.clientHeight)).toBe(48);
  expect(await field(page, 'cvv').evaluate((input) => (input.getRootNode() as ShadowRoot).host.clientHeight)).toBe(60);

  const { sessions, instances } = await fake(page);
  expect(instances).toEqual([{ clientId: 'first', components: ['card-fields'] }]);
  expect(sessions.map(({ kind }) => kind)).toEqual(['pay']);
  expect(sessions[0].updates).toEqual([{ amount: { value: '10.00', currencyCode: 'USD' } }]);
  expect(sessions[0].fields).toContainEqual({
    type: 'number',
    placeholder: 'Number',
    style: { input: { color: 'red' } }
  });
});

test('the visitor pays, and the page gets the answer', async ({ page }) => {
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await pay(page);
  expect((await fake(page)).submits).toEqual([['order', { billingAddress: { postalCode: '95131' } }]]);
  await answer(page, 'failed');
  await expect(log(page)).toHaveText('first number | failed order');
  await expect(page.locator('#result')).toHaveText('failed');

  await pay(page);
  await answer(page, 'succeeded');
  await expect(log(page)).toHaveText('first number | failed order | succeeded order');
  await expect(page.locator('#result')).toHaveText('succeeded');
  await expect(field(page, 'number')).toHaveValue('4111');
});

test('a second click during a payment sends nothing and gets the same answer', async ({ page }) => {
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await pay(page);
  await click(page, 'Pay');
  await page.waitForTimeout(100);
  expect(await submits(page)).toBe(1);
  await answer(page, 'succeeded');
  await expect(log(page)).toHaveText('first number | succeeded order | succeeded order');
});

test('what PayPal refuses is an error, and the visitor can try again', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalCards');
  await expect(field(page, 'number')).toBeVisible();
  await click(page, 'Pay');
  await expect(log(page)).toHaveText(/^none CardFields form submit failed: .*number field is empty or invalid"$/);
  await expect(page.locator('#result')).toHaveText(/CardFields form submit failed/);
  await field(page, 'number').fill('4111');
  await pay(page);
  await answer(page, 'succeeded');
  await expect(page.locator('#result')).toHaveText('succeeded');
  expect(errors).toEqual([]);
});

test('an order that fails is an error', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalCards?noOrder');
  await expect(field(page, 'number')).toBeVisible();
  await click(page, 'Pay');
  await expect(log(page)).toHaveText('none no order');
  expect(await submits(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('a payment before PayPal has loaded is an error', async ({ page }) => {
  await page.goto('/paypalCards?below');
  await page.getByRole('button', { name: 'Pay', exact: true }).evaluate((button) => (button as HTMLElement).click());
  await expect(log(page)).toHaveText('none svelte-third-parties: PayPal has not loaded yet');
});

for (const part of ['form', 'number', undefined]) {
  test(`a payment ends when the ${part ?? 'provider'} goes away`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/paypalCards');
    await field(page, 'number').fill('4111');
    await pay(page);
    await click(page, part ? `Toggle ${part}` : 'Toggle');
    await expect(log(page)).toHaveText(/\| none .*the card fields have left the page during the payment$/);
    await click(page, part ? `Toggle ${part}` : 'Toggle');
    await field(page, 'number').fill('4222');
    await pay(page);
    await answer(page, 'succeeded');
    await expect(log(page)).toHaveText(/\| succeeded order$/);
    expect(errors).toEqual([]);
  });
}

test('a payment ends when the form goes away before the order exists', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalCards?slow');
  await field(page, 'number').fill('4111');
  await click(page, 'Pay');
  await click(page, 'Toggle form');
  await expect(log(page)).toHaveText(/\| none .*have left the page during the payment$/);
  await click(page, 'Answer');
  await page.waitForTimeout(100);
  expect(await submits(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('a field can go and come back without an effect on the others', async ({ page }) => {
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await click(page, 'Toggle name');
  await expect(field(page, 'name')).toHaveCount(0);
  await click(page, 'Toggle name');
  await expect(field(page, 'name')).toBeVisible();
  await expect(field(page, 'number')).toHaveValue('4111');
  await field(page, 'cvv').fill('123');
  await click(page, 'Toggle number');
  await expect(field(page, 'number')).toHaveCount(0);
  await click(page, 'Toggle number');
  await expect(field(page, 'number')).toBeVisible();
  await expect(field(page, 'cvv')).toHaveValue('123');
  expect(await sessions(page)).toBe(1);
});

test('the other fields wait for the number, which PayPal needs', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalCards?noNumber');
  await expect.poll(() => sessions(page).catch(() => 0)).toBe(1);
  await page.waitForTimeout(100);
  await expect(field(page, 'cvv')).toHaveCount(0);
  await click(page, 'Pay');
  await expect(log(page)).toHaveText(/^none .*needs a PayPalCardNumberField/);
  await click(page, 'Toggle number');
  await expect(field(page, 'cvv')).toBeVisible();
  await expect(field(page, 'name')).toBeVisible();
  expect(errors).toEqual([]);
});

test('only other options draw the fields anew', async ({ page }) => {
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await click(page, 'Same number');
  await expect(field(page, 'number')).toHaveValue('4111');
  expect(await sessions(page)).toBe(1);
  await click(page, 'Other number');
  await expect(field(page, 'number')).toHaveAttribute('placeholder', '番号');
  await expect(field(page, 'cvv')).toBeVisible();
  expect(await sessions(page)).toBe(2);
});

test('a payment goes on while the page changes', async ({ page }) => {
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await pay(page);
  await click(page, 'Other number');
  await click(page, 'Japanese');
  await expect.poll(async () => (await fake(page)).instances.length).toBe(2);
  await page.waitForTimeout(100);
  expect(await sessions(page)).toBe(1);
  await answer(page, 'succeeded');
  await expect(log(page)).toHaveText('first number | succeeded order');
  await expect(field(page, 'number')).toHaveAttribute('placeholder', '番号');
});

test('a payment goes on when PayPal refuses the new settings', async ({ page }) => {
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await pay(page);
  await page.evaluate(() => Object.assign(window, { refuses: true }));
  await click(page, 'Japanese');
  await page.waitForTimeout(200);
  await answer(page, 'succeeded');
  await expect(log(page)).toHaveText('first number | succeeded order');
  await expect(page.locator('#card')).toHaveText('no such locale');
});

test('while PayPal loads anew, only a payment that has begun goes on', async ({ page }) => {
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await pay(page);
  await page.evaluate(() => Object.assign(window, { held: new Promise(() => {}) }));
  await click(page, 'Japanese');
  await click(page, 'Pay');
  await answer(page, 'succeeded');
  await expect(log(page)).toHaveText('first number | succeeded order | succeeded order');
  await click(page, 'Pay');
  await expect(log(page)).toHaveText(/order \| none .*PayPal has not loaded yet$/);
  expect(await submits(page)).toBe(1);
});

test('a second field of one kind takes the place of the first', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalCards?twice');
  await expect(field(page, 'number')).toHaveCount(1);
  await page.waitForTimeout(300);
  expect(await sessions(page)).toBeLessThan(3);
  expect(errors).toEqual([]);
});

test('events reach the latest handlers, and the amount PayPal', async ({ page }) => {
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await click(page, 'Other cart');
  await field(page, 'cvv').fill('123');
  await expect(log(page)).toHaveText('first number | second cvv');
  const { sessions } = await fake(page);
  expect(sessions.map(({ updates }) => updates)).toEqual([
    [{ amount: { value: '10.00', currencyCode: 'USD' } }, { amount: { value: '20.00', currencyCode: 'USD' } }]
  ]);
});

test('settings that the page removes go away, and wait for the end of a payment', async ({ page }) => {
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await pay(page);
  await click(page, 'No amount');
  await page.waitForTimeout(100);
  const updates = async () => (await fake(page)).sessions.map(({ updates }) => updates);
  expect(await updates()).toEqual([[{ amount: { value: '10.00', currencyCode: 'USD' } }]]);
  await answer(page, 'succeeded');
  await expect.poll(updates).toEqual([[{ amount: { value: '10.00', currencyCode: 'USD' } }, {}]]);
  await expect(field(page, 'number')).toHaveValue('4111');
});

test('an amount that PayPal refuses is an error, and the visitor can pay', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/paypalCards');
  await field(page, 'number').fill('4111');
  await click(page, 'Empty amount');
  await expect(page.locator('#card')).toHaveText('Invalid amount format');
  await pay(page);
  await answer(page, 'succeeded');
  await expect(page.locator('#result')).toHaveText('succeeded');
  await click(page, 'Other cart');
  await expect(page.locator('#card')).toHaveText('fine');
  expect(errors).toEqual([]);
});

test('a card is saved with a client token', async ({ page }) => {
  await page.goto('/paypalCards?token');
  await field(page, 'number').fill('4111');
  await click(page, 'Save');
  await expect.poll(() => submits(page)).toBe(1);
  await answer(page, 'succeeded');
  await expect(log(page)).toHaveText('first number | succeeded token');
  expect((await fake(page)).sessions.map(({ kind }) => kind)).toEqual(['save']);
});

test('a missing part of the SDK is an error, also in the console', async ({ page }) => {
  const message = page.waitForEvent('console', (entry) => entry.type() === 'error');
  await page.goto('/paypalCards?buttons');
  await expect(page.locator('#card')).toHaveText(/add "card-fields" to the components of PayPalProvider$/);
  await message;
  await click(page, 'Pay');
  await expect(log(page)).toHaveText(/^none .*add "card-fields"/);
});

test('components that ask for the same ways to pay share a request', async ({ page }) => {
  await page.goto('/paypalCards?eligible');
  const eligible = page.locator('.eligible');
  await expect(eligible).toHaveText('loading unknown');
  await expect(eligible).toHaveText('done true');
  await click(page, 'Second');
  await click(page, 'Same payload');
  await expect(eligible).toHaveText(['done true', 'done true']);
  expect((await fake(page)).finds).toEqual([{ currencyCode: 'USD' }]);
  await click(page, 'Other payload');
  await expect(eligible).toHaveText(['done false', 'done false']);
  expect((await fake(page)).finds).toEqual([{ currencyCode: 'USD' }, { currencyCode: 'XXX' }]);
});

test('without a payload PayPal decides from the visitor alone', async ({ page }) => {
  await page.goto('/paypalCards?eligible&noPayload');
  await expect(page.locator('.eligible')).toHaveText('done true');
  expect((await fake(page)).finds).toEqual([null]);
});

test('without the answer there is an error, and the next component asks again', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { offline: true }));
  await page.goto('/paypalCards?eligible');
  const eligible = page.locator('.eligible');
  await expect(eligible).toHaveText('done unknown Failed to fetch');
  await page.evaluate(() => Object.assign(window, { offline: false }));
  await click(page, 'Second');
  await expect(eligible.last()).toHaveText('done true');
});

test('an answer of the server needs no request', async ({ page }) => {
  await page.goto('/paypalCards?eligible&hydrated');
  await expect(page.locator('.eligible')).toHaveText('done true');
  expect((await fake(page)).finds).toEqual([]);
});

test('another client ID is an error, because PayPal keeps the access of the first', async ({ page }) => {
  await page.goto('/paypalCards?eligible&shops');
  const eligible = page.locator('.eligible');
  await expect(eligible.first()).toHaveText('done true');
  await expect(eligible.last()).toHaveText(/^done\s+unknown\s.*already uses PayPal with another clientId/);
});

test('the answer for one client ID is not that for the next', async ({ page }) => {
  await page.goto('/paypalCards?eligible');
  const eligible = page.locator('.eligible');
  await expect(eligible).toHaveText('done true');
  await click(page, 'Other shop');
  await expect(eligible).toHaveText(/^done\s+unknown\s.*already uses PayPal with another clientId/);
});
