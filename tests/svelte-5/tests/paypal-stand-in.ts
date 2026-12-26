import type { Page } from '@playwright/test';
import { expect } from './fixtures';

export interface StandIn {
  /** The browser opens no window. PayPal shows a layer on the page then, unless the page wants a window. */
  blocked?: boolean;
  fake: {
    instances: Record<string, unknown>[];
    sessions: { method: string; options: string[] }[];
    canceled: number;
    starts: object[];
    finds: (object | null)[];
  };
}

/** Behaves as the real one was measured to do. The window of PayPal is a box on the page. */
const api = `(() => {
  // Only the first script of a page counts, and it leaves the older SDK alone
  if (window.fake) return;
  window.fake = { instances: [], sessions: [], canceled: 0, starts: [], finds: [] };

  const button = (tag, label, width) => customElements.define(tag, class extends HTMLElement {
    static observedAttributes = ['countrycode', 'productcode'];
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).innerHTML =
        '<style>:host { display: inline-block; line-height: 0; vertical-align: middle; width: ' + width + 'px; height: 45px }' +
        ':host([type]:not([type=""])) { width: 225px } :host(.hidden) { display: none } button { width: 100%; height: 100% }</style>' +
        '<button>' + label + '</button>';
      this.disabled = this.hasAttribute('disabled');
    }
    connectedCallback() {
      this.attributeChangedCallback();
      if (tag === 'paypal-basic-card-button' && this.parentElement.localName !== 'paypal-basic-card-container') {
        console.error(new Error('<paypal-basic-card-button> must be a direct child of <paypal-basic-card-container>'));
      }
    }
    // It draws nothing until it knows the country
    attributeChangedCallback() {
      const needed = { 'paypal-pay-later-button': ['countrycode', 'productcode'], 'paypal-credit-button': ['countrycode'] };
      this.classList.toggle('hidden', !!needed[tag]?.some((name) => !this.getAttribute(name)));
    }
    get disabled() { return this.shadowRoot.querySelector('button').disabled; }
    set disabled(value) { this.shadowRoot.querySelector('button').disabled = !!value; }
  });
  customElements.define('paypal-basic-card-container', class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).innerHTML =
        '<style>:host { display: inline-block; width: 225px; height: auto !important }</style><slot></slot>';
    }
  });
  button('paypal-button', 'PayPal', 135);
  button('venmo-button', 'Venmo', 135);
  button('paypal-pay-later-button', 'Pay Later', 225);
  button('paypal-credit-button', 'Credit', 225);
  button('paypal-basic-card-button', 'Card', 225);

  const session = (method, id = 'orderId') => (options) => {
    const names = Object.keys(options).filter((name) => options[name] !== undefined);
    window.fake.sessions.push({ method, options: names });
    if (method.includes('Venmo') && names.some((name) => name.startsWith('onShipping'))) throw new Error('not for venmo');
    const guest = method.includes('Guest');
    let box;
    let ended = false;
    let target;
    const close = () => { box?.remove(); ended = true; };
    const finish = async (name, data, state) => {
      close();
      if (target) target.disabled = false;
      try {
        await options[name]?.(data);
      } catch (error) {
        options.onError?.(error);
        state = 'error';
      }
      options.onComplete?.({ paymentSessionState: state });
    };
    const params = new URLSearchParams(location.search);
    const token = params.get('approval_token_id');
    return {
      async start(mode, promise) {
        // There is an event only in the step of the click, in which browsers allow a window
        const { targetElement, ...rest } = mode;
        window.fake.starts.push({ ...rest, during: window.event?.type });
        if (!options.onApprove) throw new Error('the onApprove callback is required for this presentationMode');
        if (promise && names.some((name) => name.startsWith('create'))) throw new Error('cannot use both');
        if (window.blocked && mode.presentationMode === 'popup') throw Object.assign(new Error('unable to open popup'), { code: 'ERR_DEV_UNABLE_TO_OPEN_POPUP' });
        let value = options[id];
        if (mode.presentationMode === 'redirect') return { redirectURL: 'https://paypal.example/' + value };
        box = document.createElement('div');
        box.className = 'paypal-window';
        const add = (name, run) => {
          const button = document.createElement('button');
          button.textContent = name;
          button.onclick = run;
          box.append(button);
          return button;
        };
        // The visitor sees the order before
        const approve = add('Approve', () => finish('onApprove', { [id]: value, payerId: 'visitor' }, 'approved'));
        approve.disabled = true;
        add('Close', () => finish('onCancel', value ? { [id]: value } : {}, 'canceled'));
        if (guest) {
          // The form is below the button, which does nothing until it is gone
          target = targetElement;
          if (target?.localName !== 'paypal-basic-card-button') throw new Error('targetElement must be a <paypal-basic-card-button> element.');
          target.disabled = true;
          target.after(box);
        } else {
          document.body.append(box);
        }
        // It looks at the order only when its window is there
        await new Promise((resolve) => setTimeout(resolve, 50));
        try {
          value ??= (await promise)?.[id];
          if (typeof value !== 'string') throw new Error('order ID must be a string');
          approve.disabled = false;
        } catch (error) {
          close();
          if (target) target.disabled = false;
          throw error;
        }
      },
      cancel() {
        window.fake.canceled++;
        // The form of the card button goes without a call, and the button stays disabled
        if (guest) box?.replaceChildren();
        else if (box && !ended) finish('onCancel', options[id] ? { [id]: options[id] } : {}, 'canceled');
      },
      destroy: close,
      // It does not look at what has been paid or saved
      ...(!/Guest|Subscription|Venmo/.test(method) && { hasReturned: () => params.has('token') || !!token }),
      async resume() {
        const value = id === 'vaultSetupToken' ? token : params.get('token');
        const payerId = params.get('PayerID');
        await (payerId
          ? finish('onApprove', { [id]: value ?? undefined, payerId }, 'approved')
          : finish('onCancel', { [id]: value ?? undefined }, 'canceled'));
      }
    };
  };

  const parts = {
    'paypal-payments': [
      ['createPayPalOneTimePaymentSession'],
      ['createPayLaterOneTimePaymentSession'],
      ['createPayPalCreditOneTimePaymentSession'],
      ['createPayPalSavePaymentSession', 'vaultSetupToken'],
      ['createPayPalCreditSavePaymentSession', 'vaultSetupToken']
    ],
    'paypal-guest-payments': [['createPayPalGuestOneTimePaymentSession']],
    'paypal-subscriptions': [['createPayPalSubscriptionPaymentSession', 'subscriptionId']],
    'venmo-payments': [['createVenmoOneTimePaymentSession'], ['createVenmoSavePaymentSession', 'vaultSetupToken']]
  };
  const methods = (details) => ({ isEligible: (name) => name in details, getDetails: (name) => details[name] ?? {} });

  window[document.currentScript.dataset.namespace || 'paypal'] ??= {
    version: '6.74.0',
    async createInstance(options) {
      window.fake.instances.push(options);
      const functions = options.components.flatMap((name) => parts[name] ?? []);
      return {
        ...Object.fromEntries(functions.map(([method, id]) => [method, session(method, id)])),
        async findEligibleMethods(payload) {
          window.fake.finds.push(payload ?? null);
          await new Promise((resolve) => (window.held ? (window.answer = resolve) : setTimeout(resolve, 200)));
          if (payload?.currencyCode === 'JPY') return methods({ paypal: {} });
          return methods(
            payload?.paymentFlow === 'VAULT_WITHOUT_PAYMENT'
              ? { credit: { canBeVaulted: true, countryCode: 'US', productCode: 'CREDIT' } }
              : { paylater: { canBeVaulted: false, countryCode: 'US', productCode: 'PAYLATER' } }
          );
        },
        hydrateEligibleMethods: ({ eligible_methods }) =>
          methods(
            Object.fromEntries(
              Object.entries(eligible_methods).map(([name, { country_code, product_code }]) => [
                name,
                { countryCode: country_code, productCode: product_code }
              ])
            )
          )
      };
    }
  };
})();`;

export const standIn = (page: Page) =>
  page.route(/paypal\.com\/web-sdk\/v6\/core/, (route) => route.fulfill({ contentType: 'text/javascript', body: api }));

export const windows = (page: Page) => page.locator('.paypal-window');
export const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
export const log = (page: Page) => page.locator('output');
/** The order has reached PayPal. */
export const ordered = (page: Page) => expect(page.getByRole('button', { name: 'Approve', exact: true })).toBeEnabled();
export const fake = (page: Page) => page.evaluate(() => (window as unknown as StandIn).fake);

/** An error in the console. In Firefox its text has no message. */
export const consoleError = (page: Page, message: string | RegExp) =>
  page.waitForEvent('console', async (entry) => {
    if (entry.type() !== 'error') return false;
    const text = (await entry.args()[0]?.evaluate((error: Error) => error.message)) ?? '';
    return typeof message === 'string' ? text === message : message.test(text);
  });
