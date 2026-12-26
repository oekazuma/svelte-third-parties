---
'svelte-third-parties': minor
---

Add card fields for version 6 of the PayPal SDK: `PayPalCardFieldsProvider` with `PayPalCardNumberField`, `PayPalCardExpiryField`, `PayPalCardCvvField` and `PayPalCardNameField`. `usePayPalCardFieldsOneTimePaymentSession` takes a payment with them, and `usePayPalCardFieldsSavePaymentSession` saves a card. The names and props are those of `@paypal/react-paypal-js`. A second click during a payment sends nothing, and a payment ends with an error when the form leaves the page.

`useEligibleMethods` asks PayPal which ways to pay the visitor has, and `eligibleMethodsResponse` of `PayPalProvider` takes the answer that your server already has.

A script of PayPal that the browser blocks is requested once, not twice, when a button and `usePayPal` ask for it. `forceReRender` of `PayPalButtons` tells an empty list from an empty object.
