# svelte-third-parties

## 0.2.0

### Minor Changes

- 9f5e62a: feat: support Google consent mode, pass fields to Google Analytics, and show YouTube videos earlier
  
  - `GoogleAnalytics` and `GoogleTagManager` accept `defaultConsent`, and `updateConsent` sends the choice of the visitor.
  - `GoogleAnalytics` accepts `config`, for example to turn off the first page view or to set `user_id`.
  - `YouTubeEmbed` renders the poster and a link to the video on the server.
  - `YouTubeEmbed` always plays from `www.youtube-nocookie.com`. A Content Security Policy no longer needs `https://www.youtube.com` in `frame-src`.
  - `YouTubeEmbed` has a typed `js-api` prop.
- b1d03cf: feat: pass other HTML attributes to the iframe of `GoogleMapsEmbed`, accept any `maptype`, and ship an agent skill for setup and for migration from `@next/third-parties`

## 0.1.0

### Minor Changes

- eeab151: feat: add `GoogleAnalytics`, `GoogleTagManager`, `YouTubeEmbed`, `GoogleMapsEmbed`, `sendGAEvent` and `sendGTMEvent` under `svelte-third-parties/google`
