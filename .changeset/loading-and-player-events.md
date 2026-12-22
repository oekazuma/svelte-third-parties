---
'svelte-third-parties': minor
---

feat: load the Google scripts later, react to YouTube player events, and show sharper posters

- `GoogleAnalytics` and `GoogleTagManager` accept `trigger`, which loads the script when the browser is idle or at the first interaction, and `onBeforeStart` for commands that have to come first.
- `GoogleAnalytics` accepts `gaScriptUrl`, for server-side tagging or a Google tag gateway.
- `YouTubeEmbed` accepts `events`, the handlers of the YouTube IFrame Player API.
- `YouTubeEmbed` shows a poster with a width of 1280 pixels on wide and high-density screens, and still plays when a content blocker stops the player API.
