---
'svelte-third-parties': minor
---

Add the Meta Pixel and the TikTok Pixel

- `MetaPixel`, `sendMetaEvent` and `updateMetaConsent` from `svelte-third-parties/meta`
- `TikTokPixel`, `sendTikTokEvent` and `updateTikTokConsent` from `svelte-third-parties/tiktok`

Both components queue events until their script has loaded, hold them until the visitor agrees with `defaultConsent="denied"`, and take the same `trigger` as the Google components.
