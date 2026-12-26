---
'svelte-third-parties': minor
---

Add `svelte-third-parties/paypal/sdk-v5` with `PayPalScriptProvider`, `PayPalButtons` and `usePayPalScriptReducer`, for version 5 of the PayPal SDK. They take the props of `@paypal/react-paypal-js`, so code that uses these names can move over. Another currency or another provider does not end the payments of other buttons.

The README no longer says that versions 5 and 6 of the SDK can share a page, because PayPal advises against it.
