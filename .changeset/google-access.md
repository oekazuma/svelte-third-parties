---
'svelte-third-parties': minor
---

Add `useGoogleLogin`, `hasGrantedAllScopesGoogle` and `hasGrantedAnyScopeGoogle` to `svelte-third-parties/google-oauth`. They ask visitors for access to their data at Google, with the names and the options of `@react-oauth/google`. The script loads after the page and ahead of the click. A click that comes before it waits, and `onNonOAuthError` runs when the script is blocked.
