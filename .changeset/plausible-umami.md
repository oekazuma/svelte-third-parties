---
'svelte-third-parties': minor
---

Add `svelte-third-parties/plausible` and `svelte-third-parties/umami`. `PlausibleProvider` and `usePlausible` have the props and types of `next-plausible` 4. `UmamiAnalytics` loads Umami, and `umami` has its functions. Events from before the script wait for it, and nothing fails when a content blocker stops it.
