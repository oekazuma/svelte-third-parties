---
'svelte-third-parties': minor
---

Add the payment form of Stripe and its other elements in `svelte-third-parties/stripe`: `Elements`, `PaymentElement`, `ExpressCheckoutElement`, `AddressElement`, the fields for cards and more, `useStripe` and `useElements`. The names are those of `@stripe/react-stripe-js`. It needs `@stripe/stripe-js` 10.3 or a later 10, which is an optional peer dependency. Another `clientSecret` draws the form anew, options that Stripe refuses go to `onError`, and an element waits for the former one of its type during a transition.
