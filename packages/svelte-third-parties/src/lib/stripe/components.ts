import Address from './AddressElement.svelte';
import Card from './CardElement.svelte';
import CardCvc from './CardCvcElement.svelte';
import CardExpiry from './CardExpiryElement.svelte';
import CardNumber from './CardNumberElement.svelte';
import ContactDetails from './ContactDetailsElement.svelte';
import ExpressCheckout from './ExpressCheckoutElement.svelte';
import Iban from './IbanElement.svelte';
import LinkAuthentication from './LinkAuthenticationElement.svelte';
import Payment from './PaymentElement.svelte';
import PaymentMethodMessaging from './PaymentMethodMessagingElement.svelte';
import type { ElementType } from './types.js';

/** `getElement` of Stripe reads the property when it gets a component in place of a name. */
const withType = <Component extends object, Type extends ElementType>(component: Component, __elementType: Type) =>
  Object.assign(component, { __elementType });

export const AddressElement = /* @__PURE__ */ withType(Address, 'address');
export const CardElement = /* @__PURE__ */ withType(Card, 'card');
export const CardCvcElement = /* @__PURE__ */ withType(CardCvc, 'cardCvc');
export const CardExpiryElement = /* @__PURE__ */ withType(CardExpiry, 'cardExpiry');
export const CardNumberElement = /* @__PURE__ */ withType(CardNumber, 'cardNumber');
export const ContactDetailsElement = /* @__PURE__ */ withType(ContactDetails, 'contactDetails');
export const ExpressCheckoutElement = /* @__PURE__ */ withType(ExpressCheckout, 'expressCheckout');
export const IbanElement = /* @__PURE__ */ withType(Iban, 'iban');
export const LinkAuthenticationElement = /* @__PURE__ */ withType(LinkAuthentication, 'linkAuthentication');
export const PaymentElement = /* @__PURE__ */ withType(Payment, 'payment');
export const PaymentMethodMessagingElement = /* @__PURE__ */ withType(PaymentMethodMessaging, 'paymentMethodMessaging');
