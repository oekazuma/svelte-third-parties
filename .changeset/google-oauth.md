---
'svelte-third-parties': minor
---

Add `svelte-third-parties/google-oauth` for Sign in with Google: `GoogleOAuthProvider`, `GoogleLogin`, `useGoogleOneTapLogin`, `useGoogleOAuth` and `googleLogout`. They have the names and the props of `@react-oauth/google`, and the README lists the differences. Buttons and One Tap with the same settings share one setup of Google. The script loads when a button comes near the viewport, and for One Tap after the page has loaded. The place of a button is kept free, and each button has its own `onSuccess`. `googleLogout` also stops the automatic sign-in of Chrome, which `disableAutoSelect` of Google does not. `useGoogleLogin` is not included.
