---
'svelte-third-parties': minor
---

Add `svelte-third-parties/clarity`, `svelte-third-parties/fathom` and `svelte-third-parties/cloudflare-web-analytics`. `MicrosoftClarity` loads Microsoft Clarity, and `Clarity` has the functions of `@microsoft/clarity`. `FathomAnalytics` loads Fathom, with the functions of `fathom-client`. `CloudflareWebAnalytics` loads Cloudflare Web Analytics. Calls from before the script wait for it, and nothing fails when a content blocker stops it.
