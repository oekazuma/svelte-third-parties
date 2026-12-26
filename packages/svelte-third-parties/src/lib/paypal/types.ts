import type { Snippet } from 'svelte';

export const INSTANCE_LOADING_STATE = {
  PENDING: 'pending',
  RESOLVED: 'resolved',
  REJECTED: 'rejected'
} as const;
export type INSTANCE_LOADING_STATE = (typeof INSTANCE_LOADING_STATE)[keyof typeof INSTANCE_LOADING_STATE];

/** The errors of PayPal have a `code`. Those of `createOrder` come as they are. */
export interface OnErrorData extends Error {
  code?: string;
  isRecoverable?: boolean;
}

export interface OnApproveDataOneTimePayments {
  orderId: string;
  payerId?: string;
  /** For example `paypal`. */
  fundingSource?: string;
  billingToken?: string;
}

export interface OnCancelDataOneTimePayments {
  /** Missing when the visitor leaves before the order exists. */
  orderId?: string;
}

export interface OnCompleteData {
  paymentSessionState: 'approved' | 'canceled' | 'error';
}

export interface OnShippingAddressChangeData {
  /** Throw an error with one of these messages to refuse the address. */
  errors: Record<'ADDRESS_ERROR' | 'COUNTRY_ERROR' | 'STATE_ERROR' | 'ZIP_ERROR', string>;
  orderId: string;
  shippingAddress: { city?: string; countryCode: string; postalCode?: string; state?: string };
}

export interface OnShippingOptionsChangeData {
  /** Throw an error with one of these messages to refuse the option. */
  errors: Record<'METHOD_UNAVAILABLE' | 'STORE_UNAVAILABLE', string>;
  orderId: string;
  selectedShippingOption: {
    amount: { currencyCode: string; value: string };
    id: string;
    label: string;
    selected: boolean;
    type: string;
  };
}

export interface PayPalPresentationModeOptions {
  /**
   * `auto`, the default, opens a window, and a layer on the page when the browser blocks windows. With `redirect` and
   * `direct-app-switch` the visitor leaves the page, and `onApprove` or `onCancel` runs after the return.
   */
  presentationMode?: 'auto' | 'popup' | 'modal' | 'redirect' | 'payment-handler' | 'direct-app-switch';
  /** Whether PayPal covers the page while its window is open. */
  fullPageOverlay?: { enabled: boolean };
  /** With `enabled: false`, `handleClick` returns the `redirectURL` and the page does not move on. */
  autoRedirect?: { enabled: boolean };
}

interface PaymentSessionOptions<Approval, Cancellation = OnCancelDataOneTimePayments> {
  /**
   * Runs when the visitor has approved. Capture the order on your server here, or save there what has been approved.
   * PayPal waits for the promise and calls `onError` when it rejects.
   */
  onApprove?: (data: Approval) => Promise<void>;
  onCancel?: (data: Cancellation) => void;
  /** Runs when the payment fails, also when `createOrder` does. */
  onError?: (error: OnErrorData) => void;
  /** Runs last, whatever the result. */
  onComplete?: (data: OnCompleteData) => void;
  /** Only for `sandbox`. */
  testBuyerCountry?: string;
}

interface ShippingOptions {
  onShippingAddressChange?: (data: OnShippingAddressChangeData) => Promise<void>;
  onShippingOptionsChange?: (data: OnShippingOptionsChangeData) => Promise<void>;
}

export interface PayPalOneTimePaymentSessionOptions
  extends PaymentSessionOptions<OnApproveDataOneTimePayments>, ShippingOptions {
  orderId?: string;
  /** Whether PayPal shows that the visitor pays at once (`true`) or on your page after that (`false`). */
  commit?: boolean;
  savePayment?: boolean;
}

export interface OnApproveDataSavePayments {
  vaultSetupToken: string;
  payerId?: string;
  fundingSource?: string;
}

export interface OnCancelDataSavePayments {
  vaultSetupToken?: string;
}

export interface SavePaymentSessionOptions extends PaymentSessionOptions<
  OnApproveDataSavePayments,
  OnCancelDataSavePayments
> {
  vaultSetupToken?: string;
  clientMetadataId?: string;
}

export interface OnApproveDataSubscriptions {
  subscriptionId: string;
  payerId?: string;
  fundingSource?: string;
}

export interface PayPalSubscriptionSessionOptions
  extends PaymentSessionOptions<OnApproveDataSubscriptions>, ShippingOptions {}

export interface PayPalWarning {
  code: string;
  message: string;
  name: string;
}

export interface PayPalGuestOneTimePaymentSessionOptions
  extends PaymentSessionOptions<OnApproveDataOneTimePayments>, ShippingOptions {
  orderId?: string;
  onWarn?: (data: PayPalWarning) => void;
}

export interface VenmoOneTimePaymentSessionOptions extends PaymentSessionOptions<OnApproveDataOneTimePayments> {
  orderId?: string;
  savePayment?: boolean;
}

export interface VenmoSavePaymentSessionOptions extends PaymentSessionOptions<
  OnApproveDataSavePayments,
  OnCancelDataSavePayments
> {
  vaultSetupToken?: string;
}

/** The ID of an order that exists, or `createOrder`, which runs at the click. */
type WithOrder =
  | { createOrder: () => Promise<{ orderId: string }>; orderId?: never }
  | { createOrder?: never; orderId: string };

/** A setup token that exists, or `createVaultToken`, which runs at the click. */
type WithSetupToken =
  | { createVaultToken: () => Promise<{ vaultSetupToken: string }>; vaultSetupToken?: never }
  | { createVaultToken?: never; vaultSetupToken: string };

export type UsePayPalOneTimePaymentSessionProps = PayPalPresentationModeOptions &
  Omit<PayPalOneTimePaymentSessionOptions, 'orderId'> &
  WithOrder;
export type UsePayLaterOneTimePaymentSessionProps = UsePayPalOneTimePaymentSessionProps;
export type UsePayPalCreditOneTimePaymentSessionProps = UsePayPalOneTimePaymentSessionProps;

export type UsePayPalSavePaymentSessionProps = PayPalPresentationModeOptions &
  Omit<SavePaymentSessionOptions, 'vaultSetupToken'> &
  WithSetupToken;
export type UsePayPalCreditSavePaymentSessionProps = UsePayPalSavePaymentSessionProps;

export type UsePayPalGuestPaymentSessionProps = Pick<PayPalPresentationModeOptions, 'fullPageOverlay'> &
  Omit<PayPalGuestOneTimePaymentSessionOptions, 'orderId'> &
  WithOrder;

export interface UsePayPalSubscriptionPaymentSessionProps
  extends PayPalSubscriptionSessionOptions, Pick<PayPalPresentationModeOptions, 'fullPageOverlay'> {
  presentationMode?: 'auto' | 'popup' | 'modal' | 'payment-handler';
  /** Runs at the click. */
  createSubscription: () => Promise<{ subscriptionId: string }>;
}

interface VenmoStartOptions extends Pick<PayPalPresentationModeOptions, 'fullPageOverlay'> {
  presentationMode?: 'auto' | 'popup' | 'modal';
  /** For tests of Venmo in `sandbox`. PayPal wants to remove it one day. */
  sandboxSupport?: { enabled: boolean };
}

export type UseVenmoOneTimePaymentSessionProps = VenmoStartOptions &
  Omit<VenmoOneTimePaymentSessionOptions, 'orderId'> &
  WithOrder;
export type UseVenmoSavePaymentSessionProps = VenmoStartOptions &
  Omit<VenmoSavePaymentSessionOptions, 'vaultSetupToken'> &
  WithSetupToken;

export interface OneTimePaymentSession {
  start(
    options?: PayPalPresentationModeOptions,
    order?: Promise<{ orderId: string }>
  ): Promise<void | { redirectURL?: string }>;
  cancel(): void;
  destroy(): void;
  hasReturned?(): boolean;
  resume?(): Promise<void>;
}

/** The part of the SDK that the components use. The `components` of the provider add more functions. */
export interface SdkInstance {
  createPayPalOneTimePaymentSession(options: PayPalOneTimePaymentSessionOptions): OneTimePaymentSession;
  createCardFieldsOneTimePaymentSession(): CardFieldsSession;
  createCardFieldsSavePaymentSession(): CardFieldsSession;
  findEligibleMethods(options?: FindEligibleMethodsOptions): Promise<EligiblePaymentMethodsOutput>;
  hydrateEligibleMethods(response: FindEligiblePaymentMethodsResponse): EligiblePaymentMethodsOutput;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [name: string]: any;
}

export interface BasePaymentSessionReturn {
  /** Why no payment can start, for example a blocked script. */
  readonly error: Error | null;
  /** Whether PayPal is still loading. Disable your button until then. */
  readonly isPending: boolean;
  /** Starts the payment. Call it on a click, because browsers block the window otherwise. */
  handleClick(): Promise<void | { redirectURL?: string }>;
  /** Closes PayPal and runs `onCancel`. */
  handleCancel(): void;
  /** Closes PayPal without a call. This also happens when the component goes away. */
  handleDestroy(): void;
}

export interface PayPalGuestPaymentSessionReturn extends BasePaymentSessionReturn {
  /** For `bind:this` of the `<paypal-basic-card-button>`. */
  readonly buttonRef: { current: HTMLElement | null };
}

interface PlainButtonProps {
  disabled?: boolean;
  autoRedirect?: never;
}

export interface ButtonProps extends PlainButtonProps {
  /** The label. */
  type?: 'pay' | 'checkout' | 'buynow' | 'donate' | 'subscribe';
}

export type PayPalOneTimePaymentButtonProps = UsePayPalOneTimePaymentSessionProps & ButtonProps;
export type PayPalSavePaymentButtonProps = UsePayPalSavePaymentSessionProps & ButtonProps;
export type PayPalSubscriptionButtonProps = UsePayPalSubscriptionPaymentSessionProps & ButtonProps;
export type VenmoOneTimePaymentButtonProps = UseVenmoOneTimePaymentSessionProps & ButtonProps;
export type VenmoSavePaymentButtonProps = UseVenmoSavePaymentSessionProps & ButtonProps;
export type PayLaterOneTimePaymentButtonProps = UsePayLaterOneTimePaymentSessionProps & PlainButtonProps;
export type PayPalCreditOneTimePaymentButtonProps = UsePayPalCreditOneTimePaymentSessionProps & PlainButtonProps;
export type PayPalCreditSavePaymentButtonProps = UsePayPalCreditSavePaymentSessionProps & PlainButtonProps;
export type PayPalGuestPaymentButtonProps = UsePayPalGuestPaymentSessionProps & PlainButtonProps;

export interface ScriptOptions {
  /** `clientId` does not select it, and a page can have only one of them. */
  environment: 'sandbox' | 'production';
  /** Lets PayPal write more to the console. */
  debug?: boolean;
  /** Name for the SDK on `window`, in place of one that does not clash with the older `window.paypal`. */
  dataNamespace?: string;
  /** CSP nonce for the scripts of PayPal. */
  nonce?: string;
}

interface InstanceOptions {
  /** The parts of the SDK to load. `paypal-payments` by default. */
  components?: string[];
  /** For example `en-US`. The language of the browser by default. */
  locale?: string;
  pageType?: 'cart' | 'checkout' | 'home' | 'mini-cart' | 'product-details' | 'product-listing' | 'search-results';
  merchantId?: string | string[];
  clientMetadataId?: string;
  partnerAttributionId?: string;
  shopperSessionId?: string;
  /** Only for `sandbox`. */
  testBuyerCountry?: string;
}

type Credential = string | Promise<string> | undefined;

/** Takes the public client ID or a client token of your server. PayPal starts as soon as there is one. */
export type PayPalProviderProps = ScriptOptions &
  InstanceOptions & {
    /**
     * What the API of PayPal, `/v2/payments/find-eligible-methods`, has given your server. `useEligibleMethods` without a
     * `payload` takes it in place of a request.
     */
    eligibleMethodsResponse?: FindEligiblePaymentMethodsResponse;
    children?: Snippet;
  } & ({ clientId: Credential; clientToken?: never } | { clientToken: Credential; clientId?: never });

export type CardFieldType = 'number' | 'expiry' | 'cvv' | 'name';

type StyleSelector =
  | '.invalid'
  | '.invalid.focus'
  | 'input'
  | 'input.disabled'
  | 'input.focus'
  | 'input.invalid'
  | 'input.valid'
  | 'input::placeholder'
  | 'label'
  | 'label.disabled'
  | 'label.focus'
  | 'label.invalid'
  | 'label.valid'
  | 'label::placeholder';

type StyleProperty =
  | 'appearance'
  | 'background'
  | 'border'
  | 'borderRadius'
  | 'boxShadow'
  | 'color'
  | 'direction'
  | 'font'
  | 'fontFamily'
  | 'fontSize'
  | 'fontSizeAdjust'
  | 'fontStretch'
  | 'fontStyle'
  | 'fontVariant'
  | 'fontVariantAlternates'
  | 'fontVariantCaps'
  | 'fontVariantEastAsian'
  | 'fontVariantLigatures'
  | 'fontVariantNumeric'
  | 'fontWeight'
  | 'height'
  | 'letterSpacing'
  | 'lineHeight'
  | 'opacity'
  | 'outline'
  | 'padding'
  | 'paddingBottom'
  | 'paddingLeft'
  | 'paddingRight'
  | 'paddingTop'
  | 'textShadow'
  | 'transition';

export type MerchantStyleObject = {
  [selector in StyleSelector]?: { [property in StyleProperty]?: string | number };
};

/** Other values draw all fields anew, which empties them. */
export interface CardFieldProps {
  /** At most 20 characters, as in the other texts. */
  placeholder?: string;
  label?: string;
  /** The styles inside of the field, which the CSS of the page does not reach. */
  style?: MerchantStyleObject;
  ariaLabel?: string;
  ariaDescription?: string;
  ariaInvalidErrorMessage?: string;
  /** Class of the element around the field, for example to change its height. */
  containerClassName?: string;
  /** CSS for the element around the field. */
  containerStyles?: string;
}

export interface FieldState {
  isEmpty: boolean;
  isFocused: boolean;
  isPotentiallyValid: boolean;
  isValid: boolean;
}

export interface Card {
  code: { name: string; size: number };
  /** For example `Visa`. */
  niceType: string;
  /** For example `visa`. */
  type: string;
}

export interface EventState {
  /** The kinds of cards that the number can still have. */
  cards: Card[];
  emittedBy: CardFieldType;
  number: FieldState;
  cvv: FieldState;
  expiry: FieldState;
  name?: FieldState;
}

export interface EventPayload {
  data: EventState;
  sender: CardFieldType;
}

export type CardFieldsEventHandler = (event: EventPayload) => void;

export interface CardFieldsEventsOptions {
  blur: CardFieldsEventHandler;
  cardtypechange: CardFieldsEventHandler;
  change: CardFieldsEventHandler;
  empty: CardFieldsEventHandler;
  focus: CardFieldsEventHandler;
  /** The visitor has pressed Enter. */
  inputsubmit: CardFieldsEventHandler;
  notempty: CardFieldsEventHandler;
  validitychange: CardFieldsEventHandler;
}

export interface OrderAmount {
  currencyCode?: string;
  value?: string;
}

export interface PayPalCardFieldsProviderProps extends Partial<CardFieldsEventsOptions> {
  amount?: OrderAmount;
  /** Lets the visitor choose the brand of a card that has two. */
  isCobrandedEligible?: boolean;
  children?: Snippet;
}

export interface BillingAddress {
  addressLine1?: string;
  addressLine2?: string;
  adminArea1?: string;
  adminArea2?: string;
  countryCode?: string;
  postalCode?: string;
}

export interface SubmitOptions {
  billingAddress?: BillingAddress;
  /** The name on the card, when there is no field for it. */
  name?: string;
}

interface FlowResponse<Data> {
  data: Data & {
    errorCode?: string;
    /** Whether the bank takes over the risk, after a 3D Secure check. */
    liabilityShift?: string;
    message?: string;
  };
  /** `canceled` when the visitor has closed the 3D Secure check. */
  state: 'succeeded' | 'canceled' | 'failed';
}

export type OneTimePaymentFlowResponse = FlowResponse<{ orderId: string }>;
export type SavePaymentFlowResponse = FlowResponse<{ vaultSetupToken: string }>;

export interface CardFieldsSession {
  createCardFieldsComponent(options: object): HTMLElement;
  on(event: keyof CardFieldsEventsOptions, handler: CardFieldsEventHandler): Promise<void>;
  update(options: object): void;
  destroy(): void;
  submit(id: string, options?: SubmitOptions): Promise<OneTimePaymentFlowResponse | SavePaymentFlowResponse>;
}

export interface UsePayPalCardFieldsOneTimePaymentSessionResult {
  /**
   * Sends the card for the order. It never rejects: without an answer it resolves with `undefined`, and `error` has the
   * reason. A call during a payment sends nothing and gets the same answer.
   */
  submit(orderId: string | Promise<string>, options?: SubmitOptions): Promise<OneTimePaymentFlowResponse | undefined>;
  /** The last answer. */
  readonly submitResponse: OneTimePaymentFlowResponse | null;
  readonly error: Error | null;
}

export interface UsePayPalCardFieldsSavePaymentSessionResult {
  /** Sends the card for the setup token, as `submit` for a payment does. */
  submit(
    vaultSetupToken: string | Promise<string>,
    options?: SubmitOptions
  ): Promise<SavePaymentFlowResponse | undefined>;
  /** The last answer. */
  readonly submitResponse: SavePaymentFlowResponse | null;
  readonly error: Error | null;
}

/** The names that PayPal gives the ways to pay. */
export type FundingSource =
  | 'paypal'
  | 'paylater'
  | 'credit'
  | 'venmo'
  | 'card'
  | 'advanced_cards'
  | 'applepay'
  | 'googlepay'
  // Keeps the suggestions of the editor
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  | (string & {});

export interface FindEligibleMethodsOptions {
  amount?: string;
  currencyCode?: string;
  paymentFlow?: 'ONE_TIME_PAYMENT' | 'RECURRING_PAYMENT' | 'VAULT_WITH_PAYMENT' | 'VAULT_WITHOUT_PAYMENT';
}

export interface EligiblePaymentMethodsOutput {
  /** `card` is the button for guests, `advanced_cards` are the card fields. */
  isEligible(method: FundingSource): boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getDetails(method: FundingSource): any;
}

export interface FindEligiblePaymentMethodsResponse {
  eligible_methods: Record<string, object | undefined>;
  supplementary_data?: { buyer_country_code?: string };
}

export interface UseEligibleMethodsOptions {
  payload?: FindEligibleMethodsOptions;
}

export interface UseEligibleMethodsResult {
  /** `null` until PayPal has answered. */
  readonly eligiblePaymentMethods: EligiblePaymentMethodsOutput | null;
  readonly isLoading: boolean;
  readonly error: Error | null;
}
