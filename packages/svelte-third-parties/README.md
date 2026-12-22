# svelte-third-parties

**English** | [日本語](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.ja.md)

Easy-to-add components that load Google Analytics, Tag Manager, YouTube and Maps efficiently, keeping your Svelte and SvelteKit apps fast.

## Set up with an AI agent

Paste this prompt into your coding agent, such as Claude Code, Codex or Cursor:

```text
Set up svelte-third-parties in this project.

1. Install `svelte-third-parties` with the project's package manager.
2. Read `node_modules/svelte-third-parties/skills/svelte-third-parties/SKILL.md` and follow it. If the file is missing, read https://raw.githubusercontent.com/oekazuma/svelte-third-parties/main/packages/svelte-third-parties/skills/svelte-third-parties/SKILL.md instead.
3. Ask me which of Google Analytics, Google Tag Manager, YouTube and Google Maps I need, and for any ID or key you cannot find in the project.
```

The agent also replaces Google snippets that you wrote by hand, and ports code that uses `@next/third-parties`.

To keep the skill in your project, for example to send events later, run `npx skills add oekazuma/svelte-third-parties`. With pnpm 12.11 or later you can run [`pnpm approve`](https://pnpm.io/agent-skills) instead, which links the skill that ships in the package.

## Install

```sh
npm install svelte-third-parties
```

```sh
pnpm add svelte-third-parties
```

It requires Svelte 5 and Vite. SvelteKit is optional.

## Google Tag Manager

`GoogleTagManager` loads a [Google Tag Manager](https://developers.google.com/tag-platform/tag-manager) container during hydration. Add it to the root layout to load it on every route:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { GoogleTagManager } from 'svelte-third-parties/google';

  let { children } = $props();
</script>

<GoogleTagManager gtmId="GTM-XYZ" />

{@render children()}
```

Use `sendGTMEvent` to push an object to the data layer:

```svelte
<script>
  import { sendGTMEvent } from 'svelte-third-parties/google';
</script>

<button onclick={() => sendGTMEvent({ event: 'buttonClicked', value: 'xyz' })}>Send event</button>
```

The object goes to the data layer of the `GoogleTagManager` that was rendered last. When you use more than one data layer, pass the name as the second argument, such as `sendGTMEvent(data, 'dataLayer')`.

| Prop             | Type                                 | Description                                                                                                                 |
| ---------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `gtmId`          | `string`                             | Your GTM container ID. Usually starts with `GTM-`. Required unless `gtmScriptUrl` is set.                                   |
| `gtmScriptUrl`   | `string`                             | URL of the GTM script, for server-side tagging or a Google tag gateway. Default: `https://www.googletagmanager.com/gtm.js`. |
| `dataLayer`      | `Record<string, unknown>`            | Object to push to the data layer before the container loads.                                                                |
| `dataLayerName`  | `string`                             | Name of the data layer. Default: `dataLayer`. Replaces an `l` parameter in `gtmScriptUrl`.                                  |
| `auth`           | `string`                             | Value of the `gtm_auth` parameter for environment snippets.                                                                 |
| `preview`        | `string`                             | Value of the `gtm_preview` parameter for environment snippets.                                                              |
| `defaultConsent` | `DefaultConsent \| DefaultConsent[]` | Consent to assume until the visitor chooses, see [Consent mode](#consent-mode).                                             |
| `onBeforeStart`  | `(gtag) => void`                     | Runs after the consent commands and before all others, for commands such as `gtag('set', 'url_passthrough', true)`.         |
| `trigger`        | `'idle' \| 'interaction'`            | Loads the script later, see [Load the scripts later](#load-the-scripts-later).                                              |
| `nonce`          | `string`                             | CSP nonce for the script element.                                                                                           |

## Google Analytics

`GoogleAnalytics` loads [Google Analytics 4](https://developers.google.com/analytics/devguides/collection/ga4) through the Google tag (`gtag.js`) during hydration. If you already use Google Tag Manager, configure Google Analytics there instead of adding this component.

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { GoogleAnalytics } from 'svelte-third-parties/google';

  let { children } = $props();
</script>

<GoogleAnalytics gaId="G-XYZ" />

{@render children()}
```

Use `sendGAEvent` to send an event. It takes the same arguments as `gtag()`:

```svelte
<script>
  import { sendGAEvent } from 'svelte-third-parties/google';
</script>

<button onclick={() => sendGAEvent('event', 'buttonClicked', { value: 'xyz' })}>Send event</button>
```

Google Analytics tracks client-side navigations by itself when [Enhanced Measurement](https://support.google.com/analytics/answer/9216061) is on and "Page changes based on browser history events" is selected.

If you send `page_view` events [yourself](https://developers.google.com/analytics/devguides/collection/ga4/views?client_type=gtag#manual_pageviews), clear that option so that navigations are not counted twice, and pass `config={{ send_page_view: false }}` so that `GoogleAnalytics` does not send the page view of the initial load.

| Prop             | Type                                 | Description                                                                                                                                                                                                  |
| ---------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `gaId`           | `string`                             | Required. Your [measurement ID](https://support.google.com/analytics/answer/12270356). Usually starts with `G-`.                                                                                             |
| `gaScriptUrl`    | `string`                             | URL of `gtag.js`, for server-side tagging or a Google tag gateway. Default: `https://www.googletagmanager.com/gtag/js`.                                                                                      |
| `dataLayerName`  | `string`                             | Name of the data layer. Default: `dataLayer`.                                                                                                                                                                |
| `debugMode`      | `boolean`                            | Enables the [debug mode](https://support.google.com/analytics/answer/7201382).                                                                                                                               |
| `config`         | `Record<string, unknown>`            | [Fields of the `config` command](https://developers.google.com/analytics/devguides/collection/ga4/reference/config), such as `send_page_view` or `user_id`. Read once, when the component is first rendered. |
| `defaultConsent` | `DefaultConsent \| DefaultConsent[]` | Consent to assume until the visitor chooses, see [Consent mode](#consent-mode).                                                                                                                              |
| `onBeforeStart`  | `(gtag) => void`                     | Runs after the consent commands and before all others, for commands such as `gtag('set', 'url_passthrough', true)`.                                                                                          |
| `trigger`        | `'idle' \| 'interaction'`            | Loads the script later, see [Load the scripts later](#load-the-scripts-later).                                                                                                                               |
| `nonce`          | `string`                             | CSP nonce for the script element.                                                                                                                                                                            |

If another snippet, such as a consent banner, already defines `window.gtag`, use the same data layer name as that snippet. `GoogleAnalytics` keeps the existing function. If you change `dataLayerName` while the page is open, send the consent commands of that snippet again, because the new data layer starts empty.

## Load the scripts later

`GoogleAnalytics` and `GoogleTagManager` load their scripts during hydration. Set `trigger` to keep them out of the way while the page starts:

```svelte
<GoogleAnalytics gaId="G-XYZ" trigger="idle" />
```

| Value         | When the script loads                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| `idle`        | The page has loaded and the browser is idle. Without `requestIdleCallback`, right after the page has loaded. |
| `interaction` | The visitor moves the pointer, taps, scrolls or presses a key for the first time.                            |

The commands are queued when the component is first rendered, with the props it has then. Events that you send after that wait for the script. Visitors who leave earlier are not counted, which with `interaction` includes everyone who only looks at the page.

## Consent mode

[Consent mode](https://developers.google.com/tag-platform/security/guides/consent) tells the Google tags what a visitor agreed to. Pass the state to assume before the visitor chooses as `defaultConsent`. It is sent before any other command, and before events that you queued earlier. Call `updateConsent` with the choice:

```svelte
<script>
  import { GoogleAnalytics, updateConsent } from 'svelte-third-parties/google';

  // Runs before the tag starts, so the first page view already follows a saved choice
  $effect.pre(() => {
    if (localStorage.getItem('analytics') === 'granted') updateConsent({ analytics_storage: 'granted' });
  });

  function accept() {
    localStorage.setItem('analytics', 'granted');
    updateConsent({ analytics_storage: 'granted' });
  }
</script>

<GoogleAnalytics
  gaId="G-XYZ"
  defaultConsent={{
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied'
  }}
/>

<button onclick={accept}>Accept analytics</button>
```

`GoogleTagManager` takes the same prop. When you render both components, pass it to the one that comes first, because the defaults have to precede the commands of both. If they have different `dataLayerName` values, pass it to both.

- Google does not store the choice, so save it yourself, as in the example.
- To limit a default to some regions, pass an array, such as `[{ analytics_storage: 'denied', region: ['NO', 'DE'] }, { analytics_storage: 'granted' }]`.
- Set `wait_for_update` to the milliseconds the tags should wait for a consent banner that loads later.
- With denied consent the tags still load and send pings without cookies. To load nothing before the visitor agrees, render the component inside `{#if}`.

## YouTube Embed

`YouTubeEmbed` shows the poster image and loads the player when it is clicked. The server renders the poster and a link to the video, so both are there before any JavaScript runs. A sharper poster then replaces the first one, if YouTube has one. Safari on iPhone and iPad needs the player before the tap, so it is loaded together with the component there.

The video plays from `www.youtube-nocookie.com`, the [privacy-enhanced mode](https://support.google.com/youtube/answer/171780) of YouTube. In Safari, on mobile and with `js-api`, the script of the player API comes from `www.youtube.com`. The component uses [`lite-youtube-embed`](https://github.com/paulirish/lite-youtube-embed), which is bundled with your app and imported only where the component is used.

```svelte
<script>
  import { YouTubeEmbed } from 'svelte-third-parties/google';
</script>

<YouTubeEmbed videoid="ogfYd705cRs" height={400} params="controls=0" />
```

| Prop        | Type                  | Description                                                                                                      |
| ----------- | --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `videoid`   | `string`              | Required. YouTube video ID.                                                                                      |
| `width`     | `number \| string`    | Numbers are pixels, strings such as `100%` are used as is. By default the video fills its container up to 720px. |
| `height`    | `number \| string`    | Numbers are pixels, strings are used as is. By default it follows the 16:9 aspect ratio.                         |
| `playlabel` | `string`              | Visually hidden label of the play button.                                                                        |
| `title`     | `string`              | Text shown over the poster.                                                                                      |
| `params`    | `string`              | [Player parameters](https://developers.google.com/youtube/player_parameters#Parameters) as a query string.       |
| `style`     | `string`              | Styles for the video container. Set `background-image` to use your own poster.                                   |
| `js-api`    | `boolean`             | Makes `getYTPlayer()` of the element return the player, see below.                                               |
| `events`    | `YouTubePlayerEvents` | Handlers for the events of the player, see below. Turns `js-api` on.                                             |

Other HTML attributes are passed to the `<lite-youtube>` element.

For a vertical video, such as a Short, set `style="aspect-ratio: 9 / 16"`.

With `js-api`, you can control the video through the [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference). `getYTPlayer()` starts the video if the visitor has not done so yet:

```js
const player = await document.querySelector('lite-youtube').getYTPlayer();
player.seekTo(15);
```

Pass `events` to react to the player. The names and values are those of the [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference#Events), and `event.target` is the player:

```svelte
<script>
  import { YouTubeEmbed } from 'svelte-third-parties/google';

  let finished = $state(false);
</script>

<YouTubeEmbed
  videoid="ogfYd705cRs"
  events={{
    onStateChange: ({ data }) => {
      if (data === 0) finished = true;
    }
  }}
/>

{#if finished}<a href="/next">Next lesson</a>{/if}
```

- `onReady` runs after the visitor starts the video. In Safari on iPhone and iPad it already runs before the tap.
- One set of handlers can replace another while the video plays. Adding or removing `events` itself starts over with the poster, unless `js-api` is set.
- To type `event.target`, install `@types/youtube` and annotate the parameter, for example `(event: YT.OnStateChangeEvent) => …`.
- When a content blocker stops the script of the player API, the video still plays, but without events and `getYTPlayer()`.

## Google Maps Embed

`GoogleMapsEmbed` renders a [Maps Embed API](https://developers.google.com/maps/documentation/embed/embedding-map) iframe, which loads lazily by default.

```svelte
<script>
  import { GoogleMapsEmbed } from 'svelte-third-parties/google';
</script>

<GoogleMapsEmbed apiKey="XYZ" mode="place" q="Brooklyn Bridge, New York, NY" width="100%" height={300} />
```

| Prop              | Type                                                            | Description                                                        |
| ----------------- | --------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apiKey`          | `string`                                                        | Required. Your API key. It is visible to visitors, so restrict it. |
| `mode`            | `'place' \| 'view' \| 'directions' \| 'streetview' \| 'search'` | Required. Map mode.                                                |
| `width`           | `number \| string`                                              | Numbers are pixels, strings such as `100%` are used as is.         |
| `height`          | `number \| string`                                              | Numbers are pixels, strings are used as is.                        |
| `style`           | `string`                                                        | Styles for the iframe.                                             |
| `loading`         | `'eager' \| 'lazy'`                                             | Default: `lazy`. Use `eager` when the map is above the fold.       |
| `allowfullscreen` | `boolean`                                                       | Default: `true`.                                                   |
| `title`           | `string`                                                        | Accessible name of the iframe. Default: `Google Maps`.             |

Other HTML attributes are passed to the iframe.

The remaining props are the parameters of each map mode:

| Mode         | Required                | Optional                                    |
| ------------ | ----------------------- | ------------------------------------------- |
| `place`      | `q`                     |                                             |
| `search`     | `q`                     |                                             |
| `view`       | `center`                |                                             |
| `directions` | `origin`, `destination` | `waypoints`, `travelMode`, `avoid`, `units` |
| `streetview` | `location` or `pano`    | `heading`, `pitch`, `fov`                   |

Every mode also takes `center`, `zoom`, `maptype`, `language` and `region`. `travelMode` is sent as the API's `mode` parameter.

## Rendering and Content Security Policy

`GoogleTagManager` and `GoogleAnalytics` add their scripts from the client, so they do nothing on pages with `csr = false`.

They render no inline scripts, so `script-src` needs neither `'unsafe-inline'` nor a nonce for this package. Allow these sources for the components you use. With `'strict-dynamic'`, `GoogleTagManager` and `GoogleAnalytics` do not need theirs, because the scripts of your app, which the policy has to trust already, add them:

| Component                             | Directive        | Source                             |
| ------------------------------------- | ---------------- | ---------------------------------- |
| `GoogleTagManager`, `GoogleAnalytics` | `script-src`     | `https://www.googletagmanager.com` |
| `YouTubeEmbed`                        | `script-src`     | `https://www.youtube.com`          |
| `YouTubeEmbed`                        | `frame-src`      | `https://www.youtube-nocookie.com` |
| `YouTubeEmbed`                        | `img-src`        | `https://i.ytimg.com data:`        |
| `GoogleMapsEmbed`                     | `frame-src`      | `https://www.google.com`           |
| `YouTubeEmbed`, `GoogleMapsEmbed`     | `style-src-attr` | `'unsafe-inline'`                  |

If you set `gtmScriptUrl` or `gaScriptUrl`, allow the host of that URL. The tags you configure in Google Tag Manager or Google Analytics need [sources of their own](https://developers.google.com/tag-platform/security/guides/csp).

## Migrating from `@next/third-parties`

The components, functions and props have the same names, so change the import first:

```diff
-import { GoogleAnalytics, sendGAEvent } from '@next/third-parties/google';
+import { GoogleAnalytics, sendGAEvent } from 'svelte-third-parties/google';
```

| Next.js                            | SvelteKit                                                                                                                                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/layout.tsx`, `pages/_app.tsx` | `src/routes/+layout.svelte`                                                                                                                                                                                              |
| `app/page.tsx`, `pages/index.tsx`  | `src/routes/+page.svelte`                                                                                                                                                                                                |
| `onClick={…}`                      | `onclick={…}`                                                                                                                                                                                                            |
| `'use client'`                     | Not needed                                                                                                                                                                                                               |
| `nonce`                            | Not needed, see [Content Security Policy](#rendering-and-content-security-policy)                                                                                                                                        |
| `process.env.NEXT_PUBLIC_…`        | [`$app/env/public`](https://svelte.dev/docs/kit/environment-variables) in SvelteKit 3, after you declare the variable in `src/env.ts` with `public: true`; `$env/static/public` with the `PUBLIC_` prefix in SvelteKit 2 |
| `window.dataLayer.push(…)`         | `sendGTMEvent(…)`, because the package does not add types to `window`                                                                                                                                                    |

These parts work differently:

- The scripts start to download during hydration. The App Router of Next.js preloads them.
- `GoogleTagManager` pushes its `dataLayer` object before the `gtm.js` event, so tags that fire on that event can read it.
- The embeds have no wrapper element with `data-ntpc`. Style them with `style`, or with `class` and global CSS.

## Repository

https://github.com/oekazuma/svelte-third-parties
