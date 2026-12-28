import type { Component } from 'svelte';
import RootContactDetailsElement from '../ContactDetailsElement.svelte';
import RootExpressCheckoutElement from '../ExpressCheckoutElement.svelte';
import RootPaymentElement from '../PaymentElement.svelte';
import type { ContactDetailsElementProps, ExpressCheckoutElementProps, PaymentElementProps } from './types.js';

export { default as BillingAddressElement } from './BillingAddressElement.svelte';
export { default as CheckoutElementsProvider } from './CheckoutElementsProvider.svelte';
export { default as CurrencySelectorElement } from './CurrencySelectorElement.svelte';
export { default as ShippingAddressElement } from './ShippingAddressElement.svelte';
export { default as TaxIdElement } from './TaxIdElement.svelte';
export { useCheckoutElements } from './use-checkout-elements.js';

// The same components, but Stripe takes other options in a Checkout Session
export const ContactDetailsElement = RootContactDetailsElement as Component<ContactDetailsElementProps>;
export const ExpressCheckoutElement = RootExpressCheckoutElement as Component<ExpressCheckoutElementProps>;
export const PaymentElement = RootPaymentElement as Component<PaymentElementProps>;

export type {
  BillingAddressElementProps,
  CheckoutElementsProviderProps,
  ContactDetailsElementProps,
  CurrencySelectorElementProps,
  ExpressCheckoutElementProps,
  PaymentElementProps,
  ShippingAddressElementProps,
  StripeCheckoutElementsValue,
  StripeUseCheckoutElementsResult,
  TaxIdElementProps
} from './types.js';
