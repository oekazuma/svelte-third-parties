---
'svelte-third-parties': minor
---

Add `Script` from `svelte-third-parties/script`

It loads the script of any service that has no component of its own, and works like `next/script`: `onLoad`, `onReady`, `onError` and `strategy` have the same names. It also takes the `trigger` of the other components, loads each URL once, and tries again after a failed load.

The Google, Meta and TikTok components also load a script again that failed, when they are rendered the next time.
