import type { Snippet } from 'svelte';

export const SCRIPT_LOADING_STATE = {
  INITIAL: 'initial',
  PENDING: 'pending',
  REJECTED: 'rejected',
  RESOLVED: 'resolved'
} as const;
export type SCRIPT_LOADING_STATE = (typeof SCRIPT_LOADING_STATE)[keyof typeof SCRIPT_LOADING_STATE];

export const DISPATCH_ACTION = {
  LOADING_STATUS: 'setLoadingStatus',
  RESET_OPTIONS: 'resetOptions'
} as const;

export const FUNDING = {
  PAYPAL: 'paypal',
  VENMO: 'venmo',
  APPLEPAY: 'applepay',
  ITAU: 'itau',
  CREDIT: 'credit',
  PAYLATER: 'paylater',
  CARD: 'card',
  IDEAL: 'ideal',
  SEPA: 'sepa',
  BANCONTACT: 'bancontact',
  GIROPAY: 'giropay',
  SOFORT: 'sofort',
  EPS: 'eps',
  MYBANK: 'mybank',
  P24: 'p24',
  PAYU: 'payu',
  BLIK: 'blik',
  TRUSTLY: 'trustly',
  OXXO: 'oxxo',
  BOLETO: 'boleto',
  BOLETOBANCARIO: 'boletobancario',
  WECHATPAY: 'wechatpay',
  MERCADOPAGO: 'mercadopago',
  MULTIBANCO: 'multibanco',
  SATISPAY: 'satispay',
  PAIDY: 'paidy',
  ZIMPLER: 'zimpler',
  MAXIMA: 'maxima'
} as const;
export type FUNDING_SOURCE = (typeof FUNDING)[keyof typeof FUNDING];

/** [Options of the script](https://developer.paypal.com/sdk/js/configuration/). Those with `data` become attributes. */
export interface PayPalScriptOptions {
  /** PayPal starts when there is one, so it can be `undefined` at first. */
  clientId?: string;
  /** Has to be that of the orders. Default: `USD`. */
  currency?: string;
  /** `buttons` by default, which `PayPalButtons` needs. */
  components?: string | string[];
  /** `false` when the payment goes on at your page. */
  commit?: boolean;
  /** `capture` by default, `authorize`, `subscription` or `tokenize`. */
  intent?: string;
  /** For subscriptions and saved ways of payment. */
  vault?: boolean | string;
  /** For example `en_US`. The language of the browser by default. */
  locale?: string;
  disableFunding?: string | string[];
  enableFunding?: string | string[];
  merchantId?: string | string[];
  /** Country of the visitor for tests, only in the sandbox. */
  buyerCountry?: string;
  integrationDate?: string;
  debug?: boolean | string;
  /** Name for the SDK on `window`. By default each set of options gets one of its own. */
  dataNamespace?: string;
  /** CSP nonce for the script and for what PayPal adds to the page. */
  dataCspNonce?: string;
  dataClientToken?: string;
  dataUserIdToken?: string;
  dataClientMetadataId?: string;
  dataMerchantId?: string | string[];
  dataPageType?: string;
  dataPartnerAttributionId?: string;
  dataUid?: string;
  crossorigin?: 'anonymous' | 'use-credentials';
  /** The host of the script. PayPal finds out from the client ID whether the payment is a test. */
  environment?: 'production' | 'sandbox';
  sdkBaseUrl?: string;
}

export interface OnApproveData {
  orderID: string;
  payerID?: string | null;
  paymentID?: string | null;
  subscriptionID?: string | null;
  billingToken?: string | null;
  facilitatorAccessToken?: string;
  authCode?: string | null;
  /** The way to pay that the visitor has used. */
  paymentSource?: FUNDING_SOURCE;
  vaultSetupToken?: string | null;
}

/** What the browser asks PayPal for has no types here, because your server should ask in its place. */
// oxlint-disable-next-line typescript/no-explicit-any
type Loose = any;

export interface OnApproveActions {
  order?: Record<'capture' | 'authorize' | 'get' | 'patch', (...args: Loose[]) => Promise<Loose>>;
  subscription?: Record<'get' | 'activate', () => Promise<Loose>>;
  redirect: (url: string) => void;
  /** Lets the visitor choose another way to pay, for example when the card was declined. */
  restart: () => void;
}

export interface CreateOrderActions {
  order: { create: (order: Loose) => Promise<string> };
}

export interface CreateSubscriptionActions {
  subscription: {
    create: (subscription: Loose) => Promise<string>;
    revise: (subscriptionID: string, subscription: Loose) => Promise<string>;
  };
}

export interface OnClickActions {
  reject: () => Promise<void>;
  resolve: () => Promise<void>;
}

export interface OnInitActions {
  enable: () => Promise<void>;
  disable: () => Promise<void>;
}

interface Amount {
  currencyCode: string;
  value: string;
}

export interface ShippingOption {
  id?: string;
  label: string;
  selected: boolean;
  type: 'SHIPPING' | 'PICKUP';
  amount: Amount;
}

export interface OnShippingAddressChangeData {
  orderID?: string;
  paymentID?: string;
  paymentToken?: string;
  amount: Amount;
  shippingAddress: { city: string; state: string; countryCode: string; postalCode: string };
}

export interface OnShippingOptionsChangeData {
  orderID?: string;
  paymentID?: string;
  paymentToken?: string;
  selectedShippingOption?: ShippingOption;
}

export interface OnShippingChangeActions {
  buildOrderPatchPayload: (changes: Record<string, unknown>) => Loose;
  reject: () => Promise<void>;
}

/** [Style of the buttons](https://developer.paypal.com/sdk/js/reference/#style). */
export interface PayPalButtonStyle {
  layout?: 'vertical' | 'horizontal';
  color?: 'gold' | 'blue' | 'silver' | 'white' | 'black';
  shape?: 'rect' | 'pill' | 'sharp';
  label?: 'paypal' | 'checkout' | 'buynow' | 'pay' | 'installment' | 'subscribe' | 'donate';
  /** From 25 to 55. */
  height?: number;
  borderRadius?: number;
  disableMaxWidth?: boolean;
  tagline?: boolean;
}

export interface PayPalButtonMessage {
  amount?: number | string;
  align?: 'center' | 'left' | 'right';
  color?: 'black' | 'white';
  position?: 'top' | 'bottom';
  offer?: 'pay_later_short_term' | 'pay_later_long_term';
}

/** Fits functions for an `Error` and those with the type of the React library, `Record<string, unknown>`. */
export type PayPalError = Error & Record<string, unknown>;

/** [Options of `paypal.Buttons`](https://developer.paypal.com/sdk/js/reference/#buttons). */
export interface PayPalButtonsComponentOptions {
  /** Creates the order on your server and returns its ID. */
  createOrder?: (data: { paymentSource: FUNDING_SOURCE }, actions: CreateOrderActions) => Promise<string>;
  createSubscription?: (data: Record<string, unknown>, actions: CreateSubscriptionActions) => Promise<string>;
  createBillingAgreement?: () => Promise<string>;
  createVaultSetupToken?: () => Promise<string>;
  /** Runs when the visitor has approved the payment. Capture the order on your server. */
  onApprove?: (data: OnApproveData, actions: OnApproveActions) => Promise<void>;
  /** Runs when the visitor closes PayPal. */
  onCancel?: (data: { orderID?: string }, actions: { redirect: (url?: string) => void }) => void;
  /** Runs when a payment fails, and when the buttons cannot appear. Without it, the error is in the console. */
  onError?: (error: PayPalError) => void;
  /** Runs at a click, before the payment. Return `actions.reject()` to stop it. */
  onClick?: (data: { fundingSource?: FUNDING_SOURCE }, actions: OnClickActions) => Promise<void> | void;
  /** Runs when the buttons are there. */
  onInit?: (data: Record<string, unknown>, actions: OnInitActions) => void;
  onShippingAddressChange?: (data: OnShippingAddressChangeData, actions: OnShippingChangeActions) => Promise<void>;
  onShippingOptionsChange?: (data: OnShippingOptionsChangeData, actions: OnShippingChangeActions) => Promise<void>;
  /** @deprecated Use `onShippingAddressChange` and `onShippingOptionsChange`. */
  onShippingChange?: (data: Loose, actions: Loose) => Promise<void>;
  /** Shows only the button for this way to pay. */
  fundingSource?: FUNDING_SOURCE;
  style?: PayPalButtonStyle;
  message?: PayPalButtonMessage;
  displayOnly?: 'vaultable'[];
}

export interface PayPalButtonsComponentProps extends PayPalButtonsComponentOptions {
  class?: string;
  /** Lets no payment start, and shows the buttons paler. */
  disabled?: boolean;
  /** Draws the buttons anew when a value in it changes, for example an amount. Changes of the other props do so already. */
  forceReRender?: unknown[];
  /** Shown when the visitor cannot use the button, for example one with `fundingSource="venmo"` outside of the USA. */
  children?: Snippet;
}

export interface PayPalScriptProviderProps {
  options: PayPalScriptOptions;
  /** Waits until `dispatch` of `usePayPalScriptReducer` sets the loading status to `pending`. */
  deferLoading?: boolean;
  children?: Snippet;
}

export interface PayPalButtonsComponent {
  close: () => Promise<void>;
  isEligible: () => boolean;
  render: (container: HTMLElement | string) => Promise<void>;
  updateProps: (props: PayPalButtonsComponentOptions) => Promise<void>;
}

/** The SDK, which is `window.paypal` in the documentation of PayPal. */
export interface PayPalNamespace {
  Buttons?: (options?: PayPalButtonsComponentOptions) => PayPalButtonsComponent;
  // Which other parts there are depends on `components`
  [name: string]: Loose;
}

export type ScriptReducerAction =
  | { type: typeof DISPATCH_ACTION.LOADING_STATUS; value: typeof SCRIPT_LOADING_STATE.PENDING }
  | { type: typeof DISPATCH_ACTION.RESET_OPTIONS; value: PayPalScriptOptions };
