---
'svelte-third-parties': minor
---

Add the other buttons of version 6 of the PayPal SDK, with the names and props of `@paypal/react-paypal-js`: `PayLaterOneTimePaymentButton`, `PayPalCreditOneTimePaymentButton`, `PayPalGuestPaymentButton` for cards without an account, `VenmoOneTimePaymentButton`, `PayPalSubscriptionButton`, and `PayPalSavePaymentButton`, `PayPalCreditSavePaymentButton` and `VenmoSavePaymentButton`, which save an account without a payment. Each of them has a function for a button of your own, such as `usePayPalSubscriptionPaymentSession`.

Pay Later and PayPal Credit show their button when PayPal offers them to the visitor. `usePayPal()` has the answer as `eligiblePaymentMethods`.
