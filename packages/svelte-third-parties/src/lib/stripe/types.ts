import type {
  Stripe,
  StripeAddressElement,
  StripeAddressElementChangeEvent,
  StripeAddressElementOptions,
  StripeCardCvcElement,
  StripeCardCvcElementChangeEvent,
  StripeCardCvcElementOptions,
  StripeCardElement,
  StripeCardElementChangeEvent,
  StripeCardElementOptions,
  StripeCardExpiryElement,
  StripeCardExpiryElementChangeEvent,
  StripeCardExpiryElementOptions,
  StripeCardNumberElement,
  StripeCardNumberElementChangeEvent,
  StripeCardNumberElementOptions,
  StripeContactDetailsElement,
  StripeContactDetailsElementChangeEvent,
  StripeContactDetailsElementOptions,
  StripeElements,
  StripeElementsOptions,
  StripeEmbeddedCheckoutOptions,
  StripeError,
  StripeExpressCheckoutElement,
  StripeExpressCheckoutElementAvailablePaymentMethodsChangeEvent,
  StripeExpressCheckoutElementClickEvent,
  StripeExpressCheckoutElementConfirmEvent,
  StripeExpressCheckoutElementOptions,
  StripeExpressCheckoutElementReadyEvent,
  StripeExpressCheckoutElementShippingAddressChangeEvent,
  StripeExpressCheckoutElementShippingRateChangeEvent,
  StripeIbanElement,
  StripeIbanElementChangeEvent,
  StripeIbanElementOptions,
  StripeLinkAuthenticationElement,
  StripeLinkAuthenticationElementChangeEvent,
  StripeLinkAuthenticationElementOptions,
  StripePaymentElement,
  StripePaymentElementAvailablePaymentMethodsChangeEvent,
  StripePaymentElementChangeEvent,
  StripePaymentElementFieldChangeEvent,
  StripePaymentElementOptions,
  StripePaymentMethodMessagingElement,
  StripePaymentMethodMessagingElementOptions
} from '@stripe/stripe-js';
import type { Snippet } from 'svelte';

/** The elements by the name that Stripe has for them. */
export interface ElementsByType {
  address: StripeAddressElement;
  card: StripeCardElement;
  cardCvc: StripeCardCvcElement;
  cardExpiry: StripeCardExpiryElement;
  cardNumber: StripeCardNumberElement;
  contactDetails: StripeContactDetailsElement;
  expressCheckout: StripeExpressCheckoutElement;
  iban: StripeIbanElement;
  linkAuthentication: StripeLinkAuthenticationElement;
  payment: StripePaymentElement;
  paymentMethodMessaging: StripePaymentMethodMessagingElement;
}

export type ElementType = keyof ElementsByType;

/** Those that only exist in a Checkout Session. */
export type CheckoutElementType = 'billingAddress' | 'currencySelector' | 'shippingAddress' | 'taxId';

declare module '@stripe/stripe-js' {
  interface StripeElements {
    /** Finds the element of a component, for example `CardElement`. */
    getElement<Type extends ElementType>(component: { readonly __elementType: Type }): ElementsByType[Type] | null;
  }
}

export interface ProviderProps {
  /**
   * The result of [`loadStripe`](https://docs.stripe.com/js/initializing), or `null` as long as there is none.
   * Call `loadStripe` in the script of a component or module, not in the markup.
   */
  stripe: PromiseLike<Stripe | null> | Stripe | null;
  /** Runs when Stripe does not load or does not accept an option. Without it the error is in the console. */
  onError?: (error: Error) => void;
}

export interface ElementsProps extends ProviderProps {
  /**
   * The [options for all elements](https://docs.stripe.com/js/elements_object/create). Stripe gets the ones that change.
   * Another `clientSecret` is another payment and draws the fields again.
   */
  options?: StripeElementsOptions;
  /** Gets both objects, which are `null` until Stripe has loaded. */
  children?: Snippet<[{ stripe: Stripe | null; elements: StripeElements | null }]>;
}

export interface BoxProps {
  /** The `id` of the element around the fields. */
  id?: string;
  /** Stripe adds [classes for its states](https://docs.stripe.com/js/element/the_element_container) to it. */
  class?: string;
}

interface FieldProps<Type extends ElementType, Options> extends BoxProps {
  /** Stripe gets the ones that change. */
  options?: Options;
  /** Runs when the fields are there. */
  onReady?: (element: ElementsByType[Type]) => unknown;
  onFocus?: (event: { elementType: Type }) => unknown;
  onBlur?: (event: { elementType: Type }) => unknown;
  onEscape?: () => unknown;
}

interface InputProps<Type extends ElementType, Options, ChangeEvent> extends FieldProps<Type, Options> {
  onChange?: (event: ChangeEvent) => unknown;
}

interface LoadErrorProps<Type extends ElementType | CheckoutElementType> {
  /** Runs when Stripe cannot show the element. */
  onLoadError?: (event: { elementType: Type; error: StripeError }) => unknown;
}

export interface LoaderProps<Type extends ElementType | CheckoutElementType> extends LoadErrorProps<Type> {
  /** Runs when the placeholder of Stripe is there. */
  onLoaderStart?: (event: { elementType: Type }) => unknown;
}

interface NetworkProps<Type extends ElementType> extends LoadErrorProps<Type> {
  onNetworksChange?: (event: { elementType: Type }) => unknown;
}

interface SavedPaymentMethodEvent {
  elementType: 'payment';
  success: boolean;
  error?: string;
  payment_method: StripePaymentElementChangeEvent['value']['payment_method'];
}

export interface CardElementProps
  extends InputProps<'card', StripeCardElementOptions, StripeCardElementChangeEvent>, NetworkProps<'card'> {}

export interface CardNumberElementProps
  extends
    InputProps<'cardNumber', StripeCardNumberElementOptions, StripeCardNumberElementChangeEvent>,
    NetworkProps<'cardNumber'> {}

export type CardExpiryElementProps = InputProps<
  'cardExpiry',
  StripeCardExpiryElementOptions,
  StripeCardExpiryElementChangeEvent
>;

export type CardCvcElementProps = InputProps<'cardCvc', StripeCardCvcElementOptions, StripeCardCvcElementChangeEvent>;

export type IbanElementProps = InputProps<'iban', StripeIbanElementOptions, StripeIbanElementChangeEvent>;

export interface LinkAuthenticationElementProps
  extends
    InputProps<
      'linkAuthentication',
      StripeLinkAuthenticationElementOptions,
      StripeLinkAuthenticationElementChangeEvent
    >,
    LoaderProps<'linkAuthentication'> {}

export interface ContactDetailsElementProps
  extends
    InputProps<'contactDetails', StripeContactDetailsElementOptions, StripeContactDetailsElementChangeEvent>,
    LoaderProps<'contactDetails'> {}

export interface AddressElementProps
  extends InputProps<'address', StripeAddressElementOptions, StripeAddressElementChangeEvent>, LoaderProps<'address'> {
  options: StripeAddressElementOptions;
}

export interface PaymentElementProps
  extends InputProps<'payment', StripePaymentElementOptions, StripePaymentElementChangeEvent>, LoaderProps<'payment'> {
  onSavedPaymentMethodRemove?: (event: SavedPaymentMethodEvent) => unknown;
  onSavedPaymentMethodUpdate?: (event: SavedPaymentMethodEvent) => unknown;
  onAvailablePaymentMethodsChange?: (event: StripePaymentElementAvailablePaymentMethodsChangeEvent) => unknown;
  onFieldChange?: (event: StripePaymentElementFieldChangeEvent) => unknown;
}

export interface ExpressCheckoutElementProps
  extends
    Omit<FieldProps<'expressCheckout', StripeExpressCheckoutElementOptions>, 'onReady'>,
    LoadErrorProps<'expressCheckout'> {
  /** Runs with the payment methods that the visitor can use. */
  onReady?: (event: StripeExpressCheckoutElementReadyEvent) => unknown;
  /** Runs when the visitor has agreed to pay. Confirm the payment in it. */
  onConfirm: (event: StripeExpressCheckoutElementConfirmEvent) => unknown;
  /** Has to call `event.resolve` within one second. */
  onClick?: (event: StripeExpressCheckoutElementClickEvent) => unknown;
  onCancel?: (event: { elementType: 'expressCheckout' }) => unknown;
  onShippingAddressChange?: (event: StripeExpressCheckoutElementShippingAddressChangeEvent) => unknown;
  onShippingRateChange?: (event: StripeExpressCheckoutElementShippingRateChangeEvent) => unknown;
  onAvailablePaymentMethodsChange?: (event: StripeExpressCheckoutElementAvailablePaymentMethodsChangeEvent) => unknown;
}

export interface EmbeddedCheckoutProviderProps extends ProviderProps {
  /**
   * The [options of the page](https://docs.stripe.com/js/embedded_checkout/create), which appears when there is a
   * `clientSecret` or a `fetchClientSecret`. Another `clientSecret` is another Checkout Session and draws the page again.
   * The handlers can change at any time, but Stripe only knows the ones that are there when the page appears.
   */
  options: Omit<StripeEmbeddedCheckoutOptions, 'clientSecret' | 'fetchClientSecret'> & {
    clientSecret?: string | null;
    fetchClientSecret?: (() => Promise<string>) | null;
  };
  children?: Snippet;
}

/** The place for the page, which has the height that Stripe gives it. */
export type EmbeddedCheckoutProps = BoxProps;

export interface PaymentMethodMessagingElementProps extends BoxProps, LoadErrorProps<'paymentMethodMessaging'> {
  options?: StripePaymentMethodMessagingElementOptions;
  onReady?: (element: StripePaymentMethodMessagingElement) => unknown;
}
