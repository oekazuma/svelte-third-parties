import type {
  StripeCheckoutAddressElementOptions,
  StripeCheckoutContactDetailsElementOptions,
  StripeCheckoutElementsSdk,
  StripeCheckoutElementsSdkOptions,
  StripeCheckoutExpressCheckoutElementOptions,
  StripeCheckoutLoadActionsSuccess,
  StripeCheckoutPaymentElementOptions,
  StripeCheckoutSession,
  StripeCurrencySelectorElement,
  StripeTaxIdElement,
  StripeTaxIdElementChangeEvent,
  StripeTaxIdElementOptions
} from '@stripe/stripe-js';
import type { Snippet } from 'svelte';
import type {
  AddressElementProps as RootAddressElementProps,
  BoxProps,
  ContactDetailsElementProps as RootContactDetailsElementProps,
  ExpressCheckoutElementProps as RootExpressCheckoutElementProps,
  LoaderProps,
  PaymentElementProps as RootPaymentElementProps,
  ProviderProps
} from '../types.js';

/** The session with everything that a page can do with it. */
export type StripeCheckoutElementsValue = StripeCheckoutSession &
  Omit<StripeCheckoutElementsSdk, 'on' | 'loadActions'> &
  Omit<StripeCheckoutLoadActionsSuccess, 'getSession'>;

export type StripeUseCheckoutElementsResult =
  | { type: 'loading' }
  | { type: 'success'; checkout: StripeCheckoutElementsValue }
  | { type: 'error'; error: { message: string } };

export interface CheckoutElementsProviderProps extends ProviderProps {
  /**
   * The [options of the session](https://docs.stripe.com/js/custom_checkout/init). Nothing happens without a `clientSecret`.
   * Another one is another Checkout Session and draws the fields again. Of the others, Stripe gets a new `appearance` and
   * new `fonts` of the `elementsOptions`.
   */
  options: Omit<StripeCheckoutElementsSdkOptions, 'clientSecret'> & {
    clientSecret?: StripeCheckoutElementsSdkOptions['clientSecret'] | null;
  };
  /** Gets what `useCheckoutElements` gives. */
  children?: Snippet<[StripeUseCheckoutElementsResult]>;
}

export type PaymentElementProps = Omit<RootPaymentElementProps, 'options'> & {
  options?: StripeCheckoutPaymentElementOptions;
};

export type ContactDetailsElementProps = Omit<RootContactDetailsElementProps, 'options'> & {
  /** Has nothing to set. Stripe ignores `defaultValues` here and takes those of the provider. */
  options?: StripeCheckoutContactDetailsElementOptions;
};

export type BillingAddressElementProps = Omit<RootAddressElementProps, 'options'> & {
  options?: StripeCheckoutAddressElementOptions;
};

export type ShippingAddressElementProps = BillingAddressElementProps;

export type ExpressCheckoutElementProps = Omit<
  RootExpressCheckoutElementProps,
  'options' | 'onClick' | 'onShippingAddressChange' | 'onShippingRateChange'
> & { options?: Partial<StripeCheckoutExpressCheckoutElementOptions> };

export interface CurrencySelectorElementProps extends BoxProps, LoaderProps<'currencySelector'> {
  onReady?: (element: StripeCurrencySelectorElement) => unknown;
  onEscape?: () => unknown;
}

export interface TaxIdElementProps extends BoxProps, LoaderProps<'taxId'> {
  options: StripeTaxIdElementOptions;
  onChange?: (event: StripeTaxIdElementChangeEvent) => unknown;
  onReady?: (element: StripeTaxIdElement) => unknown;
  onEscape?: () => unknown;
}
