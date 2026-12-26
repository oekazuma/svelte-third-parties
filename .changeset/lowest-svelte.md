---
'svelte-third-parties': patch
---

All components compile and run with Svelte 5.0.0, the lowest version that `peerDependencies` allows.

`YouTubeEmbed` did not compile before 5.20.3. With Svelte before 5.14.4 and a new version of its dependency `esrap`, almost no component compiled, because the published files had types in them. They are plain JavaScript now. `PopupButton` and `PopupWidget` of Calendly made the server throw with Svelte before 5.25.6 and that version of `esrap`.

With Svelte before 5.57.2 `GoogleMapsEmbed` still requests its map twice on a page that the server has rendered, because Svelte puts the iframe in place again.
