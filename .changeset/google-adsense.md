---
'svelte-third-parties': minor
---

Add `Adsense` for the ad units of Google AdSense in `svelte-third-parties/google-adsense`, with the props of `@ctrl/react-adsense`, apart from `adSlot` in place of `slot`, and without `pageLevelAds`. It loads the script, waits until the ad has a width, and shows a `fallback` when there is no ad.
