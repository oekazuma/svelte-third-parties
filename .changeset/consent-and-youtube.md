---
'svelte-third-parties': minor
---

feat: support Google consent mode, pass fields to Google Analytics, and show YouTube videos earlier

- `GoogleAnalytics` and `GoogleTagManager` accept `defaultConsent`, and `updateConsent` sends the choice of the visitor.
- `GoogleAnalytics` accepts `config`, for example to turn off the first page view or to set `user_id`.
- `YouTubeEmbed` renders the poster and a link to the video on the server.
- `YouTubeEmbed` always plays from `www.youtube-nocookie.com`. A Content Security Policy no longer needs `https://www.youtube.com` in `frame-src`.
- `YouTubeEmbed` has a typed `js-api` prop.
