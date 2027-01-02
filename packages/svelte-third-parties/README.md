# svelte-third-parties

**English** | [日本語](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.ja.md)

Easy-to-add components that load third-party services such as Google Analytics, Meta Pixel, YouTube and Google Maps efficiently, keeping your Svelte and SvelteKit apps fast.

## Set up with an AI agent

Paste this prompt into your coding agent, such as Claude Code, Codex or Cursor:

```text
Set up svelte-third-parties in this project.

1. Install `svelte-third-parties` with the project's package manager.
2. Read `node_modules/svelte-third-parties/skills/svelte-third-parties/SKILL.md` and follow it. If the file is missing, read https://raw.githubusercontent.com/oekazuma/svelte-third-parties/main/packages/svelte-third-parties/skills/svelte-third-parties/SKILL.md instead.
3. Ask me which services I need, such as Google Analytics, YouTube or Google Maps, and for any ID or key you cannot find in the project.
```

The agent also replaces snippets that you wrote by hand, and ports code from Next.js and React, such as code that uses `@next/third-parties` or `next/script`.

To keep the skill in your project, for example to send events later, run `npx skills add oekazuma/svelte-third-parties`. With pnpm 12.11 or later you can run [`pnpm approve`](https://pnpm.io/agent-skills) instead, which links the skill that ships in the package.

## Add analytics with the Svelte CLI

The [Svelte CLI](https://svelte.dev/docs/cli/sv-add) installs the package, asks which services you want and for their IDs, and adds them to the root layout:

```sh
npx sv add svelte-third-parties
```

It knows the services that stand once in the root layout: Google Analytics, Google Tag Manager, Meta Pixel, TikTok Pixel, Plausible, Umami, Microsoft Clarity, Cloudflare Web Analytics, Fathom, Matomo, PostHog and Mixpanel. For Fathom, Matomo, PostHog and Mixpanel it also adds the code that counts navigations, and `posthog-js` or `mixpanel-browser`. Choose no service to install only the package. For a new project, `npx sv create --add svelte-third-parties` does the same.

- Your layout stays as it is, apart from the lines that are added. Without SvelteKit they go into `src/App.svelte`.
- You can run it again to add another service.
- It needs version 1 of the CLI or a newer one. When `npx` still uses an older one, run `npx sv@latest add svelte-third-parties`.
- When your project has the ID or the component elsewhere, such as in a snippet in `src/app.html`, it changes nothing and names the file, because every visit would count twice. Remove the snippet first, or let [your coding agent](#set-up-with-an-ai-agent) replace it.
- The IDs are written into the layout. To take them from an environment variable, change that there.
- It asks nobody for consent. Where that is needed, continue with [consent mode](#consent-mode) or [the consent for the pixels](#consent-for-the-pixels).

With all answers in the command it asks nothing, for example in a script:

```sh
npx sv add svelte-third-parties="services:google-analytics,posthog+gaId:G-XYZ+posthogKey:phc_…+posthogRegion:eu" --no-download-check
```

| Service                  | Name in `services`         | Options                                                |
| ------------------------ | -------------------------- | ------------------------------------------------------ |
| Google Analytics         | `google-analytics`         | `gaId`                                                 |
| Google Tag Manager       | `google-tag-manager`       | `gtmId`                                                |
| Meta Pixel               | `meta-pixel`               | `metaPixelId`                                          |
| TikTok Pixel             | `tiktok-pixel`             | `tiktokPixelId`                                        |
| Plausible                | `plausible`                | `plausibleSrc`, the URL of your script                 |
| Umami                    | `umami`                    | `umamiWebsiteId`, `umamiSrc`, the URL of the script    |
| Microsoft Clarity        | `clarity`                  | `clarityProjectId`                                     |
| Cloudflare Web Analytics | `cloudflare-web-analytics` | `cloudflareToken`                                      |
| Fathom                   | `fathom`                   | `fathomSiteId`                                         |
| Matomo                   | `matomo`                   | `matomoUrl`, `matomoSiteId`                            |
| PostHog                  | `posthog`                  | `posthogKey`, `posthogRegion` (`us` or `eu`)           |
| Mixpanel                 | `mixpanel`                 | `mixpanelToken`, `mixpanelRegion` (`us`, `eu` or `in`) |

Commas separate the services, and `+` the options. `services:none` installs only the package. The command stops when you have uncommitted changes, unless you add `--no-git-check`. For an address in the command, such as `matomoUrl`, the CLI has to be 1.10 or newer.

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

| Prop             | Type                                 | Description                                                                                                                                                         |
| ---------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gtmId`          | `string`                             | Your GTM container ID. Usually starts with `GTM-`. Required unless `gtmScriptUrl` is set.                                                                           |
| `gtmScriptUrl`   | `string`                             | URL of the GTM script, for server-side tagging or a [Google tag gateway](#google-tags-through-your-own-domain). Default: `https://www.googletagmanager.com/gtm.js`. |
| `dataLayer`      | `Record<string, unknown>`            | Object to push to the data layer before the container loads.                                                                                                        |
| `dataLayerName`  | `string`                             | Name of the data layer. Default: `dataLayer`. Replaces an `l` parameter in `gtmScriptUrl`.                                                                          |
| `auth`           | `string`                             | Value of the `gtm_auth` parameter for environment snippets.                                                                                                         |
| `preview`        | `string`                             | Value of the `gtm_preview` parameter for environment snippets.                                                                                                      |
| `defaultConsent` | `DefaultConsent \| DefaultConsent[]` | Consent to assume until the visitor chooses, see [Consent mode](#consent-mode).                                                                                     |
| `onBeforeStart`  | `(gtag) => void`                     | Runs after the consent commands and before all others, for commands such as `gtag('set', 'url_passthrough', true)`.                                                 |
| `trigger`        | `'idle' \| 'interaction'`            | Loads the script later, see [Load the scripts later](#load-the-scripts-later).                                                                                      |
| `nonce`          | `string`                             | CSP nonce for the script element.                                                                                                                                   |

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
| `gaScriptUrl`    | `string`                             | URL of `gtag.js`, for server-side tagging or a [Google tag gateway](#google-tags-through-your-own-domain). Default: `https://www.googletagmanager.com/gtag/js`.                                              |
| `dataLayerName`  | `string`                             | Name of the data layer. Default: `dataLayer`.                                                                                                                                                                |
| `debugMode`      | `boolean`                            | Enables the [debug mode](https://support.google.com/analytics/answer/7201382).                                                                                                                               |
| `config`         | `Record<string, unknown>`            | [Fields of the `config` command](https://developers.google.com/analytics/devguides/collection/ga4/reference/config), such as `send_page_view` or `user_id`. Read once, when the component is first rendered. |
| `defaultConsent` | `DefaultConsent \| DefaultConsent[]` | Consent to assume until the visitor chooses, see [Consent mode](#consent-mode).                                                                                                                              |
| `onBeforeStart`  | `(gtag) => void`                     | Runs after the consent commands and before all others, for commands such as `gtag('set', 'url_passthrough', true)`.                                                                                          |
| `trigger`        | `'idle' \| 'interaction'`            | Loads the script later, see [Load the scripts later](#load-the-scripts-later).                                                                                                                               |
| `nonce`          | `string`                             | CSP nonce for the script element.                                                                                                                                                                            |

If another snippet, such as a consent banner, already defines `window.gtag`, use the same data layer name as that snippet. `GoogleAnalytics` keeps the existing function. If you change `dataLayerName` while the page is open, send the consent commands of that snippet again, because the new data layer starts empty.

## Meta Pixel

`MetaPixel` loads the [Meta Pixel](https://developers.facebook.com/docs/meta-pixel) during hydration and sends a `PageView`:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { MetaPixel } from 'svelte-third-parties/meta';

  let { children } = $props();
</script>

<MetaPixel pixelId="1234567890" />

{@render children()}
```

Use `sendMetaEvent` to send an event. It takes the same arguments as `fbq()`:

```svelte
<script>
  import { sendMetaEvent } from 'svelte-third-parties/meta';
</script>

<button onclick={() => sendMetaEvent('track', 'Purchase', { value: 10, currency: 'USD' })}>Buy</button>
```

The Meta Pixel sends a `PageView` for client-side navigations by itself, so do not send one in `afterNavigate`.

To use more than one pixel, render a component for each. `track` sends an event to all of them, `trackSingle` to one.

| Prop             | Type                      | Description                                                                                                                                                                                  |
| ---------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pixelId`        | `string`                  | Required. Your pixel ID, also called dataset ID.                                                                                                                                             |
| `userData`       | `Record<string, string>`  | Customer data for [advanced matching](https://developers.facebook.com/docs/meta-pixel/advanced/advanced-matching), such as `{ em: email }`. Read once, when the component is first rendered. |
| `defaultConsent` | `'granted' \| 'denied'`   | Consent to assume until the visitor chooses, see [Consent for the pixels](#consent-for-the-pixels).                                                                                          |
| `onBeforeStart`  | `(fbq) => void`           | Runs before the `init` command, for commands such as `fbq('dataProcessingOptions', ['LDU'], 0, 0)`.                                                                                          |
| `trigger`        | `'idle' \| 'interaction'` | Loads the script later, see [Load the scripts later](#load-the-scripts-later).                                                                                                               |
| `nonce`          | `string`                  | CSP nonce for the script element.                                                                                                                                                            |

## TikTok Pixel

`TikTokPixel` loads the [TikTok Pixel](https://ads.tiktok.com/help/article/tiktok-pixel) during hydration and sends a page view:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { TikTokPixel } from 'svelte-third-parties/tiktok';

  let { children } = $props();
</script>

<TikTokPixel pixelId="ABC123" />

{@render children()}
```

Use `sendTikTokEvent` to call a method of `ttq`. The name of the method comes first, so `ttq.track('Purchase', …)` becomes:

```svelte
<script>
  import { sendTikTokEvent } from 'svelte-third-parties/tiktok';
</script>

<button onclick={() => sendTikTokEvent('track', 'Purchase', { value: 10, currency: 'USD' })}>Buy</button>
```

The TikTok Pixel usually counts client-side navigations by itself. Check it with the [TikTok Pixel Helper](https://ads.tiktok.com/help/article/tiktok-pixel-helper-2.0). If they are missing for your pixel, call `sendTikTokEvent('page')` in `afterNavigate`.

To use more than one pixel, render a component for each. Events go to all of them.

| Prop             | Type                      | Description                                                                                                                       |
| ---------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `pixelId`        | `string`                  | Required. Your pixel ID.                                                                                                          |
| `scriptUrl`      | `string`                  | URL of `events.js`, if the base code of your pixel has another one. Default: `https://analytics.tiktok.com/i18n/pixel/events.js`. |
| `defaultConsent` | `'granted' \| 'denied'`   | Consent to assume until the visitor chooses, see [Consent for the pixels](#consent-for-the-pixels).                               |
| `onBeforeStart`  | `(ttq) => void`           | Runs before the page view is sent, for calls such as `ttq.identify({ email })`.                                                   |
| `trigger`        | `'idle' \| 'interaction'` | Loads the script later, see [Load the scripts later](#load-the-scripts-later).                                                    |
| `nonce`          | `string`                  | CSP nonce for the script element.                                                                                                 |

## Plausible

`PlausibleProvider` loads [Plausible](https://plausible.io) during hydration. It has the props of [`next-plausible`](https://github.com/4lejandrito/next-plausible) 4. Take the URL of the script from the settings of your site in Plausible:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { PlausibleProvider } from 'svelte-third-parties/plausible';

  let { children } = $props();
</script>

<PlausibleProvider src="https://plausible.io/js/pa-XXXXX.js" />

{@render children()}
```

`usePlausible` returns the function that sends [custom events](https://plausible.io/docs/custom-event-goals):

```svelte
<script>
  import { usePlausible } from 'svelte-third-parties/plausible';

  const plausible = usePlausible();
</script>

<button onclick={() => plausible('Signup', { props: { plan: 'pro' } })}>Sign up</button>
```

Events from before the script wait for it. When a content blocker stops the script, they are dropped without an error, and `callback` still runs. With the type of your events, `usePlausible<{ Signup: { plan: string }; Left: never }>()`, TypeScript checks their names and properties.

| Prop          | Type                      | Description                                                                                                                                                                                                                |
| ------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`         | `string`                  | Required. URL of the script.                                                                                                                                                                                               |
| `init`        | `object`                  | [Options](https://plausible.io/docs/script-extensions#plausibleinit-configuration) for `plausible.init()`, such as `customProperties`, `hashBasedRouting` and `endpoint`. Read once, when the component is first rendered. |
| `enabled`     | `boolean`                 | With `false` nothing is loaded. It does not stop a script that has run already. Default: `true`.                                                                                                                           |
| `trigger`     | `'idle' \| 'interaction'` | Loads the script later, see [Load the scripts later](#load-the-scripts-later). The script has only a few KB, so most sites do not need it.                                                                                 |
| `integrity`   | `string`                  | Hash of the script. Use it only for a file that does not change, for example on a server of your own.                                                                                                                      |
| `nonce`       | `string`                  | CSP nonce for the script element.                                                                                                                                                                                          |
| `scriptProps` | `object`                  | Other attributes for the script element.                                                                                                                                                                                   |

The second argument of `plausible()` can have these options:

| Option        | Type                                   | Description                                                                            |
| ------------- | -------------------------------------- | -------------------------------------------------------------------------------------- |
| `props`       | `object`                               | [Custom properties](https://plausible.io/docs/custom-props/introduction) of the event. |
| `revenue`     | `{ currency: string, amount: number }` | Amount for [revenue goals](https://plausible.io/docs/ecommerce-revenue-tracking).      |
| `u`           | `string`                               | Address to report in place of that of the page.                                        |
| `interactive` | `boolean`                              | `false` keeps a visit with only this event a bounce.                                   |
| `callback`    | `(result?) => void`                    | Runs when the event has been sent, and without a result when it could not be.          |

- Plausible does not count visits on `localhost` until you set `captureOnLocalhost` in `init`. It does count previews of your site on other hosts. Use `enabled` to leave them out.
- `customProperties` can be a function. It runs for every page view and event, so it can return values that change.
- Client-side navigations are counted. For the hash router of SvelteKit set `hashBasedRouting`, which counts changes of the hash in place of those of the path.
- In development, SvelteKit warns once with `history_api_conflict`, because Plausible and Umami replace `history.pushState` to notice navigations. The navigation works all the same, and production builds do not warn.
- The older script, which self-hosted versions before 3.1 have, takes its settings from its URL and attributes, not from `init`: `<PlausibleProvider src="https://plausible.example.com/js/script.js" scriptProps={{ 'data-domain': 'example.com' }} />`.

### Migrating from `next-plausible`

Import `PlausibleProvider` and `usePlausible` from `svelte-third-parties/plausible`. `PlausibleProvider` is no default export here. Coming from version 3, follow its [migration guide](https://github.com/4lejandrito/next-plausible/blob/master/MIGRATION.md) for the options.

- `enabled` is `true` by default. `next-plausible` turns itself off outside of production, which this package cannot detect. Pass a condition of your own when you need that.
- `withPlausibleProxy` becomes [`createProxy`](#analytics-through-your-own-domain), which takes the same options as `plausible`. Pass its paths to `PlausibleProvider` as `src` and as `endpoint` in `init`, because the component does not know them.
- The attributes in `scriptProps` have their HTML names, for example `crossorigin`.

## Umami

`UmamiAnalytics` loads [Umami](https://umami.is) during hydration:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { UmamiAnalytics } from 'svelte-third-parties/umami';

  let { children } = $props();
</script>

<UmamiAnalytics websiteId="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX" />

{@render children()}
```

For an instance of your own, set `src` to the URL of its script.

`umami` has the [functions of Umami](https://umami.is/docs/tracker-functions) `track`, `identify` and `captureException`:

```svelte
<script>
  import { umami } from 'svelte-third-parties/umami';
</script>

<button onclick={() => umami.track('signup', { plan: 'pro' })}>Sign up</button>
```

Unlike those of `window.umami`, you can call them before the script has loaded, and they do not fail when a content blocker stops it. The attributes `data-umami-event` work too, from the moment the script has loaded.

| Prop         | Type                                 | Description                                                                                                                                                                                   |
| ------------ | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `websiteId`  | `string`                             | Required. ID of your website in Umami.                                                                                                                                                        |
| `src`        | `string`                             | URL of the script. Default: `https://cloud.umami.is/script.js`.                                                                                                                               |
| `beforeSend` | `(type, payload) => payload \| null` | Runs before anything is sent. Return the payload, also a changed one, or `null` to send nothing. An asynchronous function needs Umami 3. Instances before 2.18 ignore it and send everything. |
| `trigger`    | `'idle' \| 'interaction'`            | Loads the script later, see [Load the scripts later](#load-the-scripts-later). The script has only a few KB, so most sites do not need it.                                                    |
| `nonce`      | `string`                             | CSP nonce for the script element.                                                                                                                                                             |

The other [options of Umami](https://umami.is/docs/tracker-configuration) are props in camel case, so `data-exclude-search="true"` becomes `excludeSearch`: `hostUrl`, `domains`, `tag`, `distinctId`, `autoTrack`, `autoPageview`, `excludeSearch`, `excludeHash`, `doNotTrack`, `performance`, `errors`, `release`, `environment`, `salt`, `saltRotation` and `fetchCredentials`. Umami reads them once, when the script loads. Some need a recent version, which its documentation names.

- Umami counts visits on `localhost` and on previews of your site too. Set `domains` to the hosts that count, for example `domains={['example.com', 'www.example.com']}`.
- Client-side navigations are counted. In development, SvelteKit warns once with `history_api_conflict`, see [Plausible](#plausible).
- A page can have one website ID. When the page already has the script of Umami, `UmamiAnalytics` uses that one with its settings.
- To send the requests through your site, see [Analytics through your own domain](#analytics-through-your-own-domain).

## Fathom

`FathomAnalytics` loads [Fathom](https://usefathom.com) during hydration. Fathom counts only the first page by itself, so call `trackPageview` after each navigation:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { FathomAnalytics, trackPageview } from 'svelte-third-parties/fathom';

  let { children } = $props();

  // `enter` is the first page, which Fathom counts itself
  afterNavigate(({ type }) => {
    if (type !== 'enter') trackPageview();
  });
</script>

<FathomAnalytics siteId="ABCDEFGH" />

{@render children()}
```

With the option `spa` Fathom counts navigations itself, but it does not suit SvelteKit. It counts as soon as the address changes. A page with a `<link rel="canonical">` still has that of the former page then, so Fathom counts the former page again. It also counts links to a part of the same page, and [shallow routing](https://svelte.dev/docs/kit/shallow-routing).

The functions have the names and arguments of [`fathom-client`](https://github.com/derrickreimer/fathom-client):

```svelte
<script>
  import { trackEvent } from 'svelte-third-parties/fathom';
</script>

<button onclick={() => trackEvent('Sign up', { _value: 100 })}>Sign up</button>
```

| Function                                        | Description                                                                                                                  |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `trackEvent(name, { _value })`                  | Sends an [event](https://usefathom.com/docs/events/overview). `_value` is an amount in cents.                                |
| `trackPageview({ url, referrer })`              | Counts a page view, without arguments that of the current page.                                                              |
| `setSite(siteId)`                               | Sends everything from now on to another site.                                                                                |
| `blockTrackingForMe()`, `enableTrackingForMe()` | Turns the tracking off in this browser, and on again, for example for your own visits. Fathom confirms both with an `alert`. |
| `isTrackingEnabled()`                           | Returns `false` after `blockTrackingForMe()`.                                                                                |
| `load(siteId, options)`                         | Loads Fathom without the component. The options are the props below, apart from `siteId`, `trigger` and `nonce`.             |

Calls from before the script wait for it. When a content blocker stops the script, they do nothing.

| Prop                                 | Type                            | Description                                                                                                                                                    |
| ------------------------------------ | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `siteId`                             | `string`                        | Required. ID of your site in Fathom.                                                                                                                           |
| `auto`                               | `boolean`                       | With `false` Fathom does not count the first page by itself. Then leave out the condition on `type` above, so that `trackPageview` counts it. Default: `true`. |
| `canonical`                          | `boolean`                       | With `false` Fathom reports the address of the page, not that of its `<link rel="canonical">`. Default: `true`.                                                |
| `honorDNT`                           | `boolean`                       | Sends nothing when the browser asks not to be tracked.                                                                                                         |
| `includedDomains`, `excludedDomains` | `string[]`                      | Hosts to count, or not to count. The [firewall](https://usefathom.com/docs/script/firewall) of your site in Fathom can do the same.                            |
| `spa`                                | `'auto' \| 'history' \| 'hash'` | Counts navigations, see above. Useful in apps without SvelteKit whose router reports no navigations.                                                           |
| `url`                                | `string`                        | URL of the script. Default: `https://cdn.usefathom.com/script.js`.                                                                                             |
| `trigger`                            | `'idle' \| 'interaction'`       | Loads the script later, see [Load the scripts later](#load-the-scripts-later). The script has only a few KB, so most sites do not need it.                     |
| `nonce`                              | `string`                        | CSP nonce for the script element.                                                                                                                              |

- Fathom counts visits on `localhost` and on previews of your site too, unless its firewall or the props above leave them out.
- When the page already has the script of Fathom, `FathomAnalytics` uses that one with its settings.

### Migrating from `fathom-client`

Import from `svelte-third-parties/fathom`, also with `import * as Fathom`. All functions and options have the same names. `Fathom.load()` may stay where it is, or becomes the component.

- Replace the code that calls `trackPageview` after a change of the route with `afterNavigate`, as above.
- A `trackPageview()` without arguments from before the script does not count the page a second time. With `auto` off it counts the page that is open when the script arrives.

## Matomo

`MatomoAnalytics` loads [Matomo](https://matomo.org), version 4 or newer, during hydration. Matomo counts only the first page by itself, so call `trackPageView` after each navigation:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { MatomoAnalytics, trackPageView } from 'svelte-third-parties/matomo';

  let { children } = $props();

  // `enter` is the first page, which the component counts
  afterNavigate(({ type }) => {
    if (type !== 'enter') trackPageView();
  });
</script>

<MatomoAnalytics url="https://matomo.example.com" siteId="1" />

{@render children()}
```

For Matomo Cloud, `url` is the address of your account, such as `https://example.matomo.cloud`. Clicks on links to other sites and on downloads are counted too.

```svelte
<script>
  import { sendEvent } from 'svelte-third-parties/matomo';
</script>

<button onclick={() => sendEvent({ category: 'Newsletter', action: 'Sign up' })}>Sign up</button>
```

| Function                                       | Description                                                                                                                                                      |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sendEvent({ category, action, name, value })` | Sends an [event](https://matomo.org/guide/reports/event-tracking/). `name` and `value`, a number, are optional.                                                  |
| `trackPageView({ href, documentTitle })`       | Counts a page view, without arguments that of the current page. It also tells Matomo the page that the visitor was on before.                                    |
| `push([command, ...values])`                   | Passes any [command](https://developer.matomo.org/api-reference/tracking-javascript) to Matomo, such as `push(['setUserId', '42'])` or `push(['trackGoal', 1])`. |

Calls from before the script wait for it. When a content blocker stops the script, they do nothing. Calls from before the component are dropped with a warning, so that nothing from before a consent is sent later.

| Prop                              | Type                      | Description                                                                                                                                                 |
| --------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`                             | `string`                  | Required. Address of your Matomo.                                                                                                                           |
| `siteId`                          | `string \| number`        | Required. ID of your site in Matomo.                                                                                                                        |
| `auto`                            | `boolean`                 | With `false` the component does not count the first page. Then leave out the condition on `type` above, so that `trackPageView` counts it. Default: `true`. |
| `onInitialization`                | `() => void`              | Runs before the first page view. Use it for commands that have to come first, such as `push(['setCustomDimension', 1, 'member'])`.                          |
| `disableCookies`                  | `boolean`                 | Counts without cookies.                                                                                                                                     |
| `enableHeartBeatTimer`            | `boolean`                 | Measures the time that visitors spend on a page more exactly, with one more request when they leave it or turn to another window.                           |
| `heartBeatTimerInterval`          | `number`                  | Seconds without another request after which this one is sent. Default: `15`. Matomo takes no less than 5.                                                   |
| `jsTrackerFile`, `phpTrackerFile` | `string`                  | Names of the two files of Matomo below `url`. Default: `matomo.js` and `matomo.php`.                                                                        |
| `trigger`                         | `'idle' \| 'interaction'` | Loads the script later, see [Load the scripts later](#load-the-scripts-later).                                                                              |
| `nonce`                           | `string`                  | CSP nonce for the script element.                                                                                                                           |

- Check the spelling of the commands that you pass to `push`. Matomo throws for one that it does not know, and before the script has loaded such a command stops the whole tracking.
- Use one `MatomoAnalytics` per page, because all trackers share the same commands. To report to a second site, call `push(['addTracker', 'https://matomo.example.com/matomo.php', '2'])` in `onInitialization`.

### Consent for Matomo

To send nothing and to store no cookies before the visitor agrees, call `requireConsent` before the first page view:

```svelte
<script>
  import { MatomoAnalytics, push } from 'svelte-third-parties/matomo';
</script>

<MatomoAnalytics url="https://matomo.example.com" siteId="1" onInitialization={() => push(['requireConsent'])} />

<button onclick={() => push(['rememberConsentGiven'])}>Accept analytics</button>
<button onclick={() => push(['forgetConsentGiven'])}>Reject analytics</button>
```

- `rememberConsentGiven` keeps the choice in a cookie for the next visits. `setConsentGiven` holds only until the next full page load.
- To count all visitors and keep only the cookies for after the consent, use `requireCookieConsent`, `rememberCookieConsentGiven` and `forgetCookieConsentGiven` in place of these commands.
- With `requireConsent` Matomo loads, and sends only the page that is open when the visitor agrees. When this is not the first page, the site from which the visitor came is lost. It is kept when you render the component inside `{#if}` after the consent, which also loads nothing before. The campaign in the address of the first page is lost both ways.

### Matomo Tag Manager

`MatomoTagManager` loads a container of the [Tag Manager](https://matomo.org/guide/tag-manager/) of Matomo. When the container has a "Matomo Analytics" tag that counts the page views, use it in place of `MatomoAnalytics`, because both together count every page twice. Without such a tag, add one in Matomo or keep `MatomoAnalytics`.

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { MatomoTagManager, pushTagManager } from 'svelte-third-parties/matomo';

  let { children } = $props();

  // The container sets `window.MatomoTagManager` when it has loaded
  afterNavigate(({ type }) => {
    if (type !== 'enter' && 'MatomoTagManager' in window) pushTagManager({ event: 'navigation' });
  });
</script>

<MatomoTagManager url="https://matomo.example.com" containerId="aBcDeF12" />

{@render children()}
```

The container counts only the page that is open when it loads. For the pages after it, change it in Matomo:

1. Add a trigger of the type "Custom Event" with the event name `navigation`.
2. Add this trigger to the "Matomo Analytics" tag that counts the page views, beside its "Pageview" trigger.
3. In this tag, set "Custom Title" to `{{PageTitle}}` and "Custom URL" to `{{PageUrl}}`. Without them Matomo gets the title and the address of the first page again.

Do not push `navigation` before the container has loaded. It would count the page that is open then once more for each of these entries.

The trigger "History Change" does not suit SvelteKit, because it runs before the page has its new title.

`pushTagManager` passes an entry to the container, such as `pushTagManager({ event: 'sign-up', plan: 'pro' })`. Entries from before the component wait for the container, also when you render it only after a consent.

| Prop           | Type                      | Description                                                                                                                                                                                                                            |
| -------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`          | `string`                  | Address of your Matomo.                                                                                                                                                                                                                |
| `containerId`  | `string`                  | ID of the container.                                                                                                                                                                                                                   |
| `containerUrl` | `string`                  | In place of these two, the address of the container. In Matomo Cloud, and for another environment than the live one, take it from the install code, for example `https://cdn.matomo.cloud/example.matomo.cloud/container_aBcDeF12.js`. |
| `trigger`      | `'idle' \| 'interaction'` | Loads the container later, see [Load the scripts later](#load-the-scripts-later).                                                                                                                                                      |
| `nonce`        | `string`                  | CSP nonce for the script element.                                                                                                                                                                                                      |

### Matomo through your own domain

Content blockers stop requests to Matomo. In SvelteKit, [`createProxy`](#analytics-through-your-own-domain) sends them through your site:

```js
// src/hooks.server.js
import { MATOMO_TOKEN } from '$app/env/private';
import { createProxy } from 'svelte-third-parties/proxy';

export const handle = createProxy({
  matomo: { path: '/otter', url: 'https://matomo.example.com', token_auth: MATOMO_TOKEN }
});
```

```svelte
<MatomoAnalytics url="/otter" siteId="1" jsTrackerFile="script.js" phpTrackerFile="send" />
```

[`$app/env/private`](https://svelte.dev/docs/kit/environment-variables) is for SvelteKit 3, where you declare the variable in `src/env.ts`. In SvelteKit 2, import it from `$env/static/private`.

Matomo has to know the address of the visitor. Otherwise it sees that of your server, can count several visitors as one, and takes their country from the wrong address. A new Matomo 6 even drops reports from the addresses of cloud providers, where your site may run. There are two ways:

- `token_auth` is a [token](https://matomo.org/faq/general/faq_114/) with the permission "write" for the site. Turn on "Only allow secure requests" when you create it. Before Matomo 6, a token has all permissions of its user, so create it as a user who has no others. Use this way for Matomo Cloud, where you cannot change the configuration.
- On a server of your own, you can leave out `token_auth` and write `proxy_client_headers[] = HTTP_X_FORWARDED_FOR` below `[General]` in `config/config.ini.php`. Everybody who can reach Matomo directly can then make up an address. When another server is in front of Matomo, read its [page about proxies](https://matomo.org/faq/how-to-install/faq_98/).

After the setup, check in the visits log of Matomo that your own visit shows the beginning of your address. With a token that is wrong or may only view, Matomo refuses the reports. The log of your server then has a line for each of them, except for those that the browser sends several at a time.

- The token goes only to Matomo, never to the browser. The proxy does not add it to a report in which a visitor claims another address, date or place, so Matomo does not believe these.
- Only the script, the reports, the containers and the settings of heatmaps and session recordings pass, and not the other pages of Matomo, such as the administration.
- Block lists know the address of the settings of heatmaps and session recordings under every path, so both stay off for visitors with such a list.

A container of the Tag Manager on your own server takes the same path, `<MatomoTagManager url="/otter" containerId="aBcDeF12" />`. Its reports go to the address in the container, so change its variable of the type "Matomo Configuration" too:

1. Set "Matomo URL" to `/otter`.
2. Set "Tracking Request Target Path" to "Custom" and "Custom Tracking Request Target Path" to `send`.
3. Leave "Bundle Tracker" on.

The containers of Matomo Cloud come from another host, which the proxy does not reach.

### Migrating from the React libraries for Matomo

From [`@socialgouv/matomo-next`](https://github.com/SocialGouv-OpenSource/matomo-next), `push`, `sendEvent` and `pushTagManager` keep their names and arguments.

- `trackAppRouter()` or `trackPagesRouter()` and the `useEffect` around it become `MatomoAnalytics` and `afterNavigate`, as above. The options that are props above have the same names.
- `initTagManager()` becomes `MatomoTagManager`, with the same options.
- `excludeUrlsPatterns`, `cleanUrl`, `onRouteChangeStart` and `onRouteChangeComplete` have no counterpart. Set `auto={false}`, and decide in `afterNavigate` whether to call `trackPageView`, and with which `href`. Events on a page that you leave out belong to the last page that you counted.
- `searchKeyword` and `searchRoutes` have none either, because Matomo finds the [searches on your site](https://matomo.org/guide/reports/site-search/) itself. It looks for parameters such as `q`, `query` and `search` in the address of the page. Add another name in the settings of your site in Matomo.
- For A/B tests and heatmaps, which are paid plugins of Matomo, pass the commands of the plugins to `push`.
- `withMatomoProxy` becomes [`createProxy`](#matomo-through-your-own-domain), with `matomoUrl` as `url`. Choose the `path` yourself, because there is no random one.

From `@datapunt/matomo-tracker-react`, `createInstance()`, `MatomoProvider` and `useMatomo()` become `MatomoAnalytics` and the functions above. `urlBase` is `url`, `trackEvent` is `sendEvent`, and `pushInstruction('name', value)` is `push(['name', value])`. Set `userId` and `customDimensions` with `push(['setUserId', …])` and `push(['setCustomDimension', id, value])` before the page view.

## Microsoft Clarity

`MicrosoftClarity` loads [Microsoft Clarity](https://clarity.microsoft.com), which records visits and draws heatmaps, during hydration. Take the project ID from the settings of your project in Clarity:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { MicrosoftClarity } from 'svelte-third-parties/clarity';

  let { children } = $props();
</script>

<MicrosoftClarity projectId="XXXXXXXXXX" />

{@render children()}
```

`Clarity` has the functions of [`@microsoft/clarity`](https://www.npmjs.com/package/@microsoft/clarity). Calls from before the script wait for it:

```svelte
<script>
  import { Clarity } from 'svelte-third-parties/clarity';
</script>

<button onclick={() => Clarity.event('signup')}>Sign up</button>
```

| Function                                                             | Description                                                                                                 |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `event(name)`                                                        | Sends an event of your own.                                                                                 |
| `setTag(key, value)`                                                 | Adds a tag to filter by. `value` is a string or an array of strings.                                        |
| `identify(customId, customSessionId?, customPageId?, friendlyName?)` | Gives the visitor an ID of yours. Clarity hashes `customId`, and shows `friendlyName` as it is.             |
| `upgrade(reason)`                                                    | Asks Clarity to record this session before others.                                                          |
| `consentV2({ ad_Storage, analytics_Storage })`                       | Tells Clarity what the visitor chose, `granted` or `denied` for each. Without an argument both are granted. |
| `consent(allowed)`                                                   | The former version of `consentV2`, which Microsoft plans to deprecate.                                      |
| `init(projectId)`                                                    | Loads Clarity without the component.                                                                        |

Clarity starts a new page at each client-side navigation, without the tags and identifiers of the former one. Set those that belong to every page in `afterNavigate`, which also runs for the first page:

```svelte
<script>
  import { afterNavigate } from '$app/navigation';
  import { Clarity } from 'svelte-third-parties/clarity';

  let { data } = $props();

  afterNavigate(() => {
    if (data.user) Clarity.identify(data.user.id);
    Clarity.setTag('plan', data.user?.plan ?? 'none');
  });
</script>
```

| Prop             | Type                      | Description                                                                     |
| ---------------- | ------------------------- | ------------------------------------------------------------------------------- |
| `projectId`      | `string`                  | Required. ID of your project in Clarity.                                        |
| `defaultConsent` | `'granted' \| 'denied'`   | Consent to assume until the visitor chooses, see [below](#consent-for-clarity). |
| `trigger`        | `'idle' \| 'interaction'` | Loads the script later, see [Load the scripts later](#load-the-scripts-later).  |
| `nonce`          | `string`                  | CSP nonce for the script element.                                               |

- A wrong project ID causes no error. Look in the network panel of the browser for requests to `clarity.ms/collect`.
- A page can have one project. Clarity ignores a second one.
- Clarity hides sensitive content of the page in its recordings. For more, set [`data-clarity-mask="true"`](https://learn.microsoft.com/clarity/setup-and-installation/clarity-masking) on an element.
- Microsoft does not allow Clarity on sites for people under the age of 18.
- In development, SvelteKit warns once with `history_api_conflict`, see [Plausible](#plausible).

### Consent for Clarity

For visitors from the European Economic Area, the United Kingdom and Switzerland, Clarity needs [their consent](https://learn.microsoft.com/clarity/setup-and-installation/clarity-consent-api-v2) to work in full. Set `defaultConsent="denied"` and call `Clarity.consentV2` with the choice:

```svelte
<script>
  import { Clarity, MicrosoftClarity } from 'svelte-third-parties/clarity';

  const tell = (state) => Clarity.consentV2({ ad_Storage: 'denied', analytics_Storage: state });

  // Runs before Clarity starts, so the first page already follows a saved choice
  $effect.pre(() => {
    const saved = localStorage.getItem('clarity');
    if (saved) tell(saved);
  });

  function choose(state) {
    localStorage.setItem('clarity', state);
    tell(state);
  }
</script>

<MicrosoftClarity projectId="XXXXXXXXXX" defaultConsent="denied" />

<button onclick={() => choose('granted')}>Accept analytics</button>
<button onclick={() => choose('denied')}>Reject analytics</button>
```

- With denied consent Clarity still records, without cookies and without connecting the pages of a visit. To load nothing before the visitor agrees, render the component inside `{#if}`.
- When cookies are on in the settings of your project, Clarity writes one at the start and removes it at once, also with `defaultConsent="denied"`. Turn them off there to prevent it. Clarity then sets them only after consent.
- Clarity also follows the [consent mode](#consent-mode) of Google when the page uses it, and a `granted` there wins over a `denied` of `consentV2`. Tell both the same.

### Migrating from `@microsoft/clarity`

Change the import to `import { Clarity } from 'svelte-third-parties/clarity'`. All functions have the same names and arguments. `Clarity.init()` may stay where it is, or becomes the component.

## Cloudflare Web Analytics

`CloudflareWebAnalytics` loads [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/), which counts visits and measures how fast your pages are.

You do not need it when your site is proxied through Cloudflare or runs on Cloudflare Pages. Turn Web Analytics on in the dashboard there, and Cloudflare adds the script by itself. For other sites, take the token from the snippet that Cloudflare shows in "Manage site":

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { CloudflareWebAnalytics } from 'svelte-third-parties/cloudflare-web-analytics';

  let { children } = $props();
</script>

<CloudflareWebAnalytics token="XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX" />

{@render children()}
```

| Prop      | Type                      | Description                                                                    |
| --------- | ------------------------- | ------------------------------------------------------------------------------ |
| `token`   | `string`                  | Required. Token of your site in Cloudflare Web Analytics.                      |
| `spa`     | `boolean`                 | With `false` only the first page is counted. Default: `true`.                  |
| `trigger` | `'idle' \| 'interaction'` | Loads the script later, see [Load the scripts later](#load-the-scripts-later). |
| `nonce`   | `string`                  | CSP nonce for the script element.                                              |

- Client-side navigations are counted, also those that change only the hash.
- Cloudflare Web Analytics has no events of your own, so there is no function for them.
- When the page already has the script of Cloudflare, `CloudflareWebAnalytics` adds nothing.

## PostHog

`PostHogProvider` starts [PostHog](https://posthog.com) for page views, events, feature flags, session replay and surveys. The components and functions have the names and props of [`@posthog/react`](https://posthog.com/docs/libraries/react). They use `posthog-js`, version 1.336.0 or newer, which you install beside this package:

```sh
npm install posthog-js
```

Newer versions of pnpm stop at `core-js`, which `posthog-js` uses, until you decide about its install script. That only prints a message, so `pnpm approve-builds '!core-js'` can refuse it.

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { posthog, PostHogProvider } from 'svelte-third-parties/posthog';

  let { children } = $props();

  afterNavigate(() => {
    posthog.capture('$pageview');
  });
</script>

<PostHogProvider
  apiKey="phc_…"
  options={{
    api_host: 'https://us.i.posthog.com',
    defaults: '2026-08-30',
    capture_pageview: false,
    capture_pageleave: true
  }}
>
  {@render children()}
</PostHogProvider>
```

PostHog can count navigations by itself, but in SvelteKit it does so before the new page is there, and reports the title of the former one. That is why the example turns it off and sends the page views in `afterNavigate`. Without SvelteKit, leave out `capture_pageview`, `capture_pageleave` and `afterNavigate`.

| Prop      | Type                      | Description                                                                                                                                                   |
| --------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apiKey`  | `string`                  | Required without `client`. Token of your project in PostHog.                                                                                                  |
| `options` | `Partial<PostHogConfig>`  | The [settings](https://posthog.com/docs/libraries/js/config) of PostHog. When they change, the new ones apply, unless only a function in them has changed.    |
| `client`  | `PostHog`                 | In place of `apiKey` and `options`, a client of `posthog-js` that you start yourself. `posthog` does not know it, so use [`usePostHog`](#events-for-posthog). |
| `trigger` | `'idle' \| 'interaction'` | Loads PostHog later, see [Load the scripts later](#load-the-scripts-later).                                                                                   |

`posthog-js` has about 120 kB. The browser loads it after your page is there, so it is not part of the first scripts, and the server never runs it.

### Events for PostHog

`posthog` has all functions of [`posthog-js`](https://posthog.com/docs/libraries/js/usage). You can also call them outside of components. Until PostHog has loaded, calls wait when a `PostHogProvider` is on the page, and are dropped when there is none:

```svelte
<script>
  import { posthog } from 'svelte-third-parties/posthog';
</script>

<button onclick={() => posthog.capture('signup', { plan: 'pro' })}>Sign up</button>
```

- A call that waits returns nothing. Before you read a value such as `posthog.get_distinct_id()`, check `posthog.__loaded`, also in an event handler.
- An event that waits keeps its time and the address of its page. A page view still gets the title of the page that is open when PostHog starts.
- For PostHog the visit begins on the page that is open when it starts. When the visitor has gone on to another page before, the campaign in the address of the first one is lost. With `trigger="interaction"` a first tap on a link can be enough for that, so leave `trigger` out when you measure campaigns.
- `usePostHog()` returns the same functions, or the `client` of the provider when it has one. Call it during the initialization of a component.
- Do not import `posthog-js` itself for this. It would become part of the first scripts, and in SvelteKit its functions can be missing on the server.

To report errors, use the error boundary of Svelte (5.3 or newer), and in SvelteKit also `handleError` in `src/hooks.client.js`:

```svelte
<svelte:boundary onerror={(error) => posthog.captureException(error)}>
  <Checkout />

  {#snippet failed()}Something went wrong.{/snippet}
</svelte:boundary>
```

### Feature flags

Inside of `PostHogProvider` these functions follow a flag. Read the value as `current`:

```svelte
<script>
  import { useFeatureFlagEnabled } from 'svelte-third-parties/posthog';

  const newCheckout = useFeatureFlagEnabled('new-checkout', false);
</script>

{#if newCheckout.current}
  <NewCheckout />
{:else}
  <Checkout />
{/if}
```

| Function                                     | `current`                                                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------------ |
| `useFeatureFlagEnabled(flag, defaultValue?)` | Whether the flag is on.                                                              |
| `useFeatureFlagVariantKey(flag)`             | The variant, or `true` or `false` for a flag without variants.                       |
| `useFeatureFlagPayload(flag)`                | The payload. To read only this does not count as a use of the flag in an experiment. |
| `useFeatureFlagResult(flag)`                 | `{ key, enabled, variant, payload }`                                                 |
| `useActiveFeatureFlags()`                    | The names of all flags that are on.                                                  |

- Until the flags have arrived, and for a flag that does not exist, `current` is `undefined` or the `defaultValue`. `useActiveFeatureFlags` gives an empty list then.
- For a flag that changes, pass a function: `useFeatureFlagEnabled(() => flag)`.

`PostHogFeature` shows its content for a flag and reports that the visitor has seen it, and the first click on it:

```svelte
<script>
  import { PostHogFeature } from 'svelte-third-parties/posthog';
</script>

<PostHogFeature flag="banner" match="summer">
  {#snippet children(payload)}<p>{payload.text}</p>{/snippet}
  {#snippet fallback()}<p>Welcome</p>{/snippet}
</PostHogFeature>
```

| Prop                        | Type                       | Description                                                                          |
| --------------------------- | -------------------------- | ------------------------------------------------------------------------------------ |
| `flag`                      | `string`                   | Required. Name of the flag.                                                          |
| `match`                     | `string \| boolean`        | Shows the content only for this variant. Without it every value except `false` does. |
| `children`                  | `Snippet<[payload]>`       | The content.                                                                         |
| `fallback`                  | `Snippet`                  | What appears otherwise, also until the flags have arrived.                           |
| `trackView`                 | `boolean`                  | Sends `$feature_view` when the content is on the screen. Default: `true`.            |
| `trackInteraction`          | `boolean`                  | Sends `$feature_interaction` at the first click. Default: `true`.                    |
| `visibilityObserverOptions` | `IntersectionObserverInit` | When the content counts as seen. By default a tenth of it is enough.                 |

Other attributes, such as `class`, go to the `<div>` around the content. For markup of your own, `captureFeatureView({ flag, posthog })` and `captureFeatureInteraction({ flag, posthog })` send the same events.

#### Flags in the HTML of the server

The visitor sees the `fallback` or the default value first, until the flags have arrived. To avoid that, [evaluate the flags on your server](https://posthog.com/docs/feature-flags/bootstrapping) and pass them on. The server then renders with them too:

```svelte
<PostHogProvider
  apiKey="phc_…"
  options={{
    // …
    bootstrap: { distinctID, featureFlags, featureFlagPayloads }
  }}
>
  {@render children()}
</PostHogProvider>
```

With these flags PostHog does not always ask for new ones when it starts. When yours may be out of date, call `posthog.reloadFeatureFlags()` in `onMount`.

### What the visitor sees

`PostHogCaptureOnViewed` sends `$element_viewed` when its content is on the screen for the first time:

```svelte
<script>
  import { PostHogCaptureOnViewed } from 'svelte-third-parties/posthog';
</script>

<PostHogCaptureOnViewed name="prices" properties={{ page: 'home' }}>
  <Prices />
</PostHogCaptureOnViewed>
```

| Prop               | Type                       | Description                                                                                  |
| ------------------ | -------------------------- | -------------------------------------------------------------------------------------------- |
| `name`             | `string`                   | Is in the event as `element_name`.                                                           |
| `properties`       | `Record<string, any>`      | More properties for the event.                                                               |
| `trackAllChildren` | `boolean`                  | Sends an event for each child element, with its position as `child_index`. Default: `false`. |
| `observerOptions`  | `IntersectionObserverInit` | When the content counts as seen. By default a tenth of it is enough.                         |

Other attributes go to the `<div>` around the content.

### Consent for PostHog

To store and count nothing before the visitor agrees, set both of these options. The first one alone still sets cookies:

```svelte
<PostHogProvider
  apiKey="phc_…"
  options={{
    // …
    opt_out_capturing_by_default: true,
    opt_out_persistence_by_default: true
  }}
>
  {@render children()}
</PostHogProvider>
```

Then pass on what the visitor chooses:

```svelte
<script>
  import { posthog } from 'svelte-third-parties/posthog';

  function accept() {
    posthog.opt_in_capturing();
    // The page that is open now
    posthog.capture('$pageview');
  }
</script>

<button onclick={accept}>Allow analytics</button>
<button onclick={() => posthog.opt_out_capturing()}>Reject analytics</button>
```

- PostHog remembers the choice for later visits.
- Events from before the consent are dropped.
- To stop PostHog after a consent, call `posthog.opt_out_capturing()`. It goes on when you only remove the `PostHogProvider`.
- PostHog still asks its server for settings and flags. To contact it only after the consent, put the provider into `{#if}`, and the pages beside it, not inside. The pages cannot use the components and functions for feature flags then, because those need the provider around them.

### PostHog through your own domain

Content blockers stop requests to PostHog. In SvelteKit, [`createProxy`](#analytics-through-your-own-domain) sends them through your site, but block lists that know the paths of PostHog still stop its events. With a [proxy of another kind](https://posthog.com/docs/advanced/proxy), set `api_host` to its address and `ui_host` to `https://us.posthog.com` or `https://eu.posthog.com`.

### Session replay with SvelteKit

When the server renders your pages, set `paths: { relative: false }` in the configuration of SvelteKit, as [PostHog recommends](https://posthog.com/docs/session-replay/troubleshooting#ensure-assets-are-imported-from-the-base-url-in-svelte). A recording then finds the styles and images of the page by their full path.

### Migrating from `@posthog/react`

Import from `svelte-third-parties/posthog`, and turn `import posthog from 'posthog-js'` into `import { posthog } from 'svelte-third-parties/posthog'`. What differs:

| `@posthog/react`                                         | `svelte-third-parties/posthog`                                                                      |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `const enabled = useFeatureFlagEnabled('a')`             | `const enabled = useFeatureFlagEnabled('a')`, then `enabled.current`. The same for the other flags. |
| `<PostHogFeature>{(payload) => …}</PostHogFeature>`      | `{#snippet children(payload)}…{/snippet}`                                                           |
| `fallback={<p>…</p>}`                                    | `{#snippet fallback()}<p>…</p>{/snippet}`                                                           |
| `PostHogErrorBoundary`, `setupReactErrorHandler`         | `<svelte:boundary>`, see [Events for PostHog](#events-for-posthog)                                  |
| `useThumbSurvey`                                         | Not available. `posthog.capture('survey sent', …)` sends the answer.                                |
| `posthog.init(…)` in `instrumentation-client` of Next.js | `PostHogProvider`                                                                                   |

## Mixpanel

`MixpanelProvider` starts [Mixpanel](https://mixpanel.com) for page views, events, feature flags and session replay. It uses the official `mixpanel-browser`, version 2.85.0 or newer, which you install beside this package:

```sh
npm install mixpanel-browser
```

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { mixpanel, MixpanelProvider } from 'svelte-third-parties/mixpanel';

  let { children } = $props();

  afterNavigate(() => {
    mixpanel.track_pageview();
  });
</script>

<MixpanelProvider token="YOUR_PROJECT_TOKEN">
  {@render children()}
</MixpanelProvider>
```

Mixpanel can count navigations by itself, but in SvelteKit it does so before the new page is there, and reports the title of the former one. That is why the example sends the page views in `afterNavigate`. Without SvelteKit, call `mixpanel.track_pageview()` where your router reports a new page. For pages without a router, set `track_pageview: true` in `config` instead.

| Prop       | Type                      | Description                                                                                                                                                                                                   |
| ---------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `token`    | `string`                  | Required without `mixpanel`. Token of your project in Mixpanel. A page keeps the first one.                                                                                                                   |
| `config`   | `Partial<Config>`         | The [settings](https://docs.mixpanel.com/docs/tracking-methods/sdks/javascript#library-configuration) of Mixpanel. When they change, the new ones apply, unless only a function in them has changed.          |
| `mixpanel` | `Mixpanel`                | In place of `token` and `config`, an instance of `mixpanel-browser` that you start yourself. The `mixpanel` that you import from this package does not know it, so use [`useMixpanel`](#events-for-mixpanel). |
| `trigger`  | `'idle' \| 'interaction'` | Loads Mixpanel later, see [Load the scripts later](#load-the-scripts-later).                                                                                                                                  |

- The browser loads about 45 kB after your page is there. The recorder has another 100 kB, and loads only when Mixpanel records a session. Both come from your site, not from the CDN of Mixpanel. The server runs none of it.
- For a project in the EU, set `api_host: 'https://api-eu.mixpanel.com'` in `config`, for one in India `'https://api-in.mixpanel.com'`. Otherwise Mixpanel drops the data.
- For clicks and other events without code, set `autocapture: { pageview: false }`. With `autocapture: true` every page counts twice.

### Events for Mixpanel

`mixpanel` has all functions of [`mixpanel-browser`](https://docs.mixpanel.com/docs/tracking-methods/sdks/javascript). You can also call them outside of components. Until Mixpanel has loaded, calls wait when a `MixpanelProvider` is on the page, and are dropped when there is none:

```svelte
<script>
  import { mixpanel } from 'svelte-third-parties/mixpanel';
</script>

<button onclick={() => mixpanel.track('Sign up', { plan: 'pro' })}>Sign up</button>
```

- An event that waits keeps its time and the address of its page, and a page view also the title.
- A call that waits returns nothing, so `mixpanel.get_distinct_id()` is `undefined` before Mixpanel has loaded. To read such a value as soon as possible, use `loaded` in `config`: `loaded: (mixpanel) => (id = mixpanel.get_distinct_id())`.
- Mixpanel takes the campaign from the address of the page that is open when it starts. With `trigger="interaction"` a first tap on a link can be enough to lose it, so leave `trigger` out when you measure campaigns.
- `useMixpanel()` returns the same functions, or the instance of the provider when it has one. Call it during the initialization of a component.
- Do not import `mixpanel-browser` itself for this. The browser would load the whole library in addition, and its functions throw, because nobody has started that one.
- For visitors with "Do Not Track" in their browser Mixpanel sends no events, unless you set `ignore_dnt: true`. With `flags: true` it still asks for the flags of the visitor. To prevent that too, [wait for the consent](#consent-for-mixpanel).

### Feature flags of Mixpanel

Turn them on with `flags: true` in `config`. Then ask for a flag, with the value for the case that there is none:

```svelte
<script>
  import { mixpanel } from 'svelte-third-parties/mixpanel';

  const checkout = mixpanel.flags.get_variant_value('checkout', 'control');
</script>

{#await checkout then variant}
  {#if variant === 'new'}
    <NewCheckout />
  {:else}
    <Checkout />
  {/if}
{/await}
```

- `get_variant_value`, `is_enabled`, `get_variant` and `get_all_variants` wait for Mixpanel and its answer. They give your value when Mixpanel cannot load, or when a content blocker stops it. With `trigger` they wait for that too.
- Those with `_sync` at the end answer at once, with your value until the flags are there.
- The answer does not change afterwards. After `mixpanel.identify(…)`, ask again.

### Consent for Mixpanel

With `consent_mode: 'require_consent'` Mixpanel stores and sends nothing before the visitor agrees:

```svelte
<MixpanelProvider token="YOUR_PROJECT_TOKEN" config={{ consent_mode: 'require_consent' }}>
  {@render children()}
</MixpanelProvider>
```

Then pass on what the visitor chooses:

```svelte
<script>
  import { mixpanel } from 'svelte-third-parties/mixpanel';

  function accept() {
    mixpanel.opt_in_tracking();
    // The page that is open now
    mixpanel.track_pageview();
  }
</script>

<button onclick={accept}>Allow analytics</button>
<button onclick={() => mixpanel.opt_out_tracking()}>Reject analytics</button>
```

- Mixpanel remembers the choice for later visits.
- Events from before the consent are dropped.
- The mode is fixed when Mixpanel starts. A later change of `consent_mode` does nothing.
- Before the consent every flag has the value that you pass, and Mixpanel writes an error into the console when you ask for one. Ask again after `opt_in_tracking()`.
- To stop Mixpanel after a consent, call `mixpanel.opt_out_tracking()`. It goes on when you only remove the `MixpanelProvider`.
- `opt_out_tracking_by_default: true` sends no events either, but it still sets a cookie, and with `flags: true` it asks for the flags.

### Session replay of Mixpanel

Set the share of the visits to record with `record_sessions_percent` in `config`, or start and stop a recording with `mixpanel.start_session_recording()` and `mixpanel.stop_session_recording()`. Mixpanel [describes the other settings](https://docs.mixpanel.com/docs/session-replay/session-replay-web), such as those for the texts that a recording leaves out.

### Mixpanel through your own domain

Content blockers stop requests to Mixpanel. In SvelteKit, [`createProxy`](#analytics-through-your-own-domain) sends them through your site:

```js
// src/hooks.server.js
import { createProxy } from 'svelte-third-parties/proxy';

export const handle = createProxy({
  mixpanel: { path: '/heron', api_host: 'https://api.mixpanel.com' }
});
```

Then give the component this path, and names for what is below it:

```svelte
<MixpanelProvider
  token="YOUR_PROJECT_TOKEN"
  config={{
    api_host: '/heron',
    api_routes: {
      track: 'events',
      engage: 'engage',
      groups: 'groups',
      record: 'record',
      flags: 'flags',
      settings: 'settings'
    }
  }}
>
  {@render children()}
</MixpanelProvider>
```

- For a project in the EU, `api_host` of the proxy is `https://api-eu.mixpanel.com`, and for one in India `https://api-in.mixpanel.com`.
- Block lists know the path `/track/` of Mixpanel on every domain, so the proxy takes `events` for it. Keep all six names, because yours replace the whole list of Mixpanel.
- When a page of your site takes every address, such as `[...path]`, and has `trailingSlash: 'always'`, write a slash at the end of each name (`'events/'`). Otherwise SvelteKit redirects every request.

With a [proxy of another kind](https://docs.mixpanel.com/docs/tracking-methods/sdks/javascript#tracking-via-proxy), set `api_host` to its address, and give `track` a name that your proxy knows. You need no `lib_base_path`, because the files come from your site.

### Migrating from `mixpanel-browser` and its React libraries

| Before                                                  | `svelte-third-parties/mixpanel`                                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `mixpanel.init('TOKEN', { … })`                         | `<MixpanelProvider token="TOKEN" config={{ … }}>`                                                      |
| `import mixpanel from 'mixpanel-browser'`               | `import { mixpanel } from 'svelte-third-parties/mixpanel'`, in every file                              |
| `track_pageview: true` or `'full-url'`                  | `mixpanel.track_pageview()` in `afterNavigate`, as in the example above                                |
| `useMixpanel()` of `react-mixpanel-browser`             | `useMixpanel()`. It is never `undefined`.                                                              |
| `name` of the provider, or `mixpanel.init(…, 'second')` | Start the second project with `mixpanel-browser` yourself, and pass what `init` returns as `mixpanel`. |

## Analytics through your own domain

Content blockers stop requests to the domains of analytics services. In SvelteKit, `createProxy` sends those for Plausible, Umami, PostHog, Mixpanel, Matomo and the [tags of Google](#google-tags-through-your-own-domain) through your site. Of the cookies and credentials that the browser sends, it passes on only the cookies of Google's tags, to Google, and the project token of Mixpanel. It runs on your server, so it does not work with `adapter-static`.

```js
// src/hooks.server.js
import { createProxy } from 'svelte-third-parties/proxy';

export const handle = createProxy({
  plausible: {
    src: 'https://plausible.io/js/pa-XXXXX.js',
    scriptPath: '/tide/script.js',
    apiPath: '/tide/event'
  },
  umami: { path: '/fern' },
  posthog: { path: '/harbor', api_host: 'https://eu.i.posthog.com' },
  mixpanel: { path: '/heron', api_host: 'https://api.mixpanel.com' }
});
```

Leave out what you do not use. Then give the components these paths:

```svelte
<PlausibleProvider src="/tide/script.js" init={{ endpoint: '/tide/event' }} />
<UmamiAnalytics websiteId="…" src="/fern/script.js" hostUrl="/fern" />
<PostHogProvider apiKey="phc_…" options={{ api_host: '/harbor', ui_host: 'https://eu.posthog.com' }}>
  {@render children()}
</PostHogProvider>
```

`MixpanelProvider` needs [`api_routes`](#mixpanel-through-your-own-domain) beside the path, and `MatomoAnalytics` the [names of its files](#matomo-through-your-own-domain).

Choose names of your own for the paths. Block lists know names such as `/plausible`, `/umami` and `/ingest`.

| Option                 | Type     | Description                                                                                                 |
| ---------------------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| `plausible.src`        | `string` | Required. URL of the script from the settings of your site. The events go to the same host.                 |
| `plausible.scriptPath` | `string` | Path of the script on your site. Default: `/js/script.js`.                                                  |
| `plausible.apiPath`    | `string` | Path on your site that takes the events. Default: `/api/event`.                                             |
| `umami.path`           | `string` | Required. The script is at `<path>/script.js`, and the events go to `<path>/api/send`.                      |
| `umami.src`            | `string` | URL of the script of your own instance. Default: that of Umami Cloud.                                       |
| `posthog.path`         | `string` | Required. Everything below this path goes to PostHog.                                                       |
| `posthog.api_host`     | `string` | Required. The `api_host` that you would use without the proxy, also that of your own instance.              |
| `mixpanel.path`        | `string` | Required. The requests of Mixpanel below this path go to Mixpanel.                                          |
| `mixpanel.api_host`    | `string` | Required. The host for the region of your project, such as `https://api-eu.mixpanel.com`.                   |
| `matomo.path`          | `string` | Required. The script is at `<path>/script.js`, and the reports go to `<path>/send`.                         |
| `matomo.url`           | `string` | Required. Address of your Matomo.                                                                           |
| `matomo.token_auth`    | `string` | Token with which Matomo [takes the address of the visitor](#matomo-through-your-own-domain) from the proxy. |
| `google.path`          | `string` | Required. Everything below this path goes to Google.                                                        |
| `google.id`            | `string` | Required. The ID of your tag or container, such as `G-XYZ` or `GTM-XYZ`.                                    |

If you have another `handle` hook, put the proxy before it:

```js
import { sequence } from '@sveltejs/kit/hooks';

export const handle = sequence(createProxy({ umami: { path: '/fern' } }), yourHandle);
```

- On paths like these, the lists EasyList, EasyPrivacy and uBlock Origin's own for privacy let Plausible, Umami and Matomo through, and Mixpanel with the names in `api_routes`. They still stop the events of PostHog, because they know its path `/i/v0/e/` on every domain. For PostHog the proxy helps only against blockers that go by the domain.
- The older script of Plausible, which self-hosted versions before 3.1 have, ignores `init` and sends its events to `/api/event` on your site. For another `apiPath`, give it the path as an attribute: `scriptProps={{ 'data-domain': 'example.com', 'data-api': '/tide/event' }}`.
- When the events of Plausible, PostHog, Mixpanel, Matomo and Google get the status 403, SvelteKit takes them for requests from another site. With the Node adapter, set [`ORIGIN`](https://svelte.dev/docs/kit/adapter-node#Environment-variables) to the address of your site.
- The services tell visitors apart by their address or take their location from it, and Plausible drops events that come from a server. The proxy passes on the address that SvelteKit has for the visitor. When that is one of your own network, it takes the one in `X-Forwarded-For`. An instance of Plausible of your own that is behind Cloudflare gets the address of your server all the same. With the Node adapter behind a CDN, set [`ADDRESS_HEADER`](https://svelte.dev/docs/kit/adapter-node#Environment-variables).
- The Node adapter refuses requests over 512 KB, which recordings of PostHog, Mixpanel and Matomo can exceed. Raise [`BODY_SIZE_LIMIT`](https://svelte.dev/docs/kit/adapter-node#Environment-variables) for them.
- Mixpanel sends its project token in `Authorization`, as a user without a password. For feature flags, recordings and settings the proxy passes on a header of this form. It cannot tell the token from a login of your own site that has a user and an empty password, such as an API key as the user.
- With `paths.base` in the configuration of SvelteKit, write it at the start of every path, here and in the components.
- The requests count towards the traffic of your host. When a service does not answer, the browser gets the status 502, and the log of your server has the reason.
- Visitors who have to agree to the analytics still have to do so.

### Google tags through your own domain

For Google Analytics, Google Tag Manager and Google Ads, `createProxy` uses the [Google tag gateway](https://developers.google.com/tag-platform/tag-manager/gateway/setup-guide?setup=manual). The script and the reports then go through your site:

```js
// src/hooks.server.js
import { createProxy } from 'svelte-third-parties/proxy';

export const handle = createProxy({ google: { path: '/lighthouse', id: 'G-XYZ' } });
```

```svelte
<GoogleAnalytics gaId="G-XYZ" gaScriptUrl="/lighthouse/" />
```

For Google Tag Manager, set `id` to that of the container, and leave out `gtmId`:

```svelte
<GoogleTagManager gtmScriptUrl="/lighthouse/" />
```

The address of the script needs the slash at the end. To check the proxy, open `/lighthouse/healthy` on your site. It shows `ok`. When Google knows the country of the visitor, `/lighthouse/?validate_geo=healthy` shows `ok` too, and an error otherwise.

- The proxy helps against blockers that go by the domain, such as those for DNS. The list EasyPrivacy, which uBlock Origin uses, still stops most reports of Google Analytics, because it knows the form of their address on every domain.
- The scripts pass that list and those named above when the path has at least seven letters. With `gtmId`, the ID is in the address of the script, and the lists stop it under every path.
- Choose a path that your site does not use. The other tags that Google loads for yours, such as those of Google Ads, take the same path. For a second tag or container on the page, add another `createProxy` with a path of its own in `sequence`.
- The scripts still send some requests to Google directly, and Google Ads most of its reports. So keep [its sources](#rendering-and-content-security-policy) in your Content Security Policy, and add `'self'` to `script-src`, `connect-src` and `img-src`. With `'self'` in `script-src`, the path can load every tag and container of Google, not only yours.
- With a `defaultConsent` for a `region`, Google has to know where the visitor is. On Vercel and Cloudflare the proxy tells it the country and the region, on Cloudflare the region only with the managed transform "Add visitor location headers". On other hosts the script asks Google itself. When a blocker stops that, what you deny in one region is denied to all visitors.
- The Node adapter does not compress the script, which has about 480 KB in place of 170 KB then. Let the server in front of it do that.
- When Cloudflare is in front of your site, Google can [set up the gateway there](https://support.google.com/google-ads/answer/16061406), without your server.

## Load the scripts later

`GoogleAnalytics`, `GoogleTagManager`, `MetaPixel`, `TikTokPixel`, `PlausibleProvider`, `UmamiAnalytics`, `FathomAnalytics`, `MatomoAnalytics`, `MatomoTagManager`, `MicrosoftClarity`, `CloudflareWebAnalytics`, `PostHogProvider`, `MixpanelProvider`, [`Adsense`](#google-adsense), [`Script`](#other-scripts), the [invisible `ReCAPTCHA`](#without-a-checkbox), [`GoogleReCaptchaProvider`](#with-a-score), the [invisible `HCaptcha`](#hcaptcha-without-a-checkbox) and [`Turnstile` without a visible widget](#turnstile-without-a-visible-widget) load their scripts during hydration. Set `trigger` to keep them out of the way while the page starts:

```svelte
<GoogleAnalytics gaId="G-XYZ" trigger="idle" />
```

| Value         | When the script loads                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| `idle`        | The page has loaded and the browser is idle. Without `requestIdleCallback`, right after the page has loaded. |
| `interaction` | The visitor moves the pointer, taps, scrolls or presses a key for the first time.                            |

The commands are queued when the component is first rendered, with the props it has then. Events that you send after that wait for the script. Visitors who leave earlier are not counted, which with `interaction` includes everyone who only looks at the page.

All Meta pixels on a page share one script. When their triggers differ, the first one that fires starts them all.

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
- Microsoft Clarity follows `updateConsent` too, but not `defaultConsent`, see [Consent for Clarity](#consent-for-clarity).

## Consent for the pixels

`MetaPixel` and `TikTokPixel` do not use the consent mode of Google. Set `defaultConsent="denied"` to keep the events, the first page view included, until the visitor agrees. Call `updateMetaConsent` or `updateTikTokConsent` with the choice, `granted` or `denied`:

```svelte
<script>
  import { MetaPixel, updateMetaConsent } from 'svelte-third-parties/meta';

  // Runs before the pixel starts, so the first page view already follows a saved choice
  $effect.pre(() => {
    const saved = localStorage.getItem('ads');
    if (saved) updateMetaConsent(saved);
  });

  function choose(state) {
    localStorage.setItem('ads', state);
    updateMetaConsent(state);
  }
</script>

<MetaPixel pixelId="1234567890" defaultConsent="denied" />

<button onclick={() => choose('granted')}>Accept ads</button>
<button onclick={() => choose('denied')}>Reject ads</button>
```

- The state applies to every pixel of the same service on the page.
- When the visitor rejects first and agrees later, the Meta Pixel sends the events from the time in between, and the TikTok Pixel drops them.
- With denied consent the scripts still load and can set cookies. TikTok sets one on `tiktok.com`. To load nothing before the visitor agrees, render the components inside `{#if}`.

## Google AdSense

`Adsense` shows an ad unit of [Google AdSense](https://adsense.google.com) and loads its script. Create the unit in AdSense and take the values from its code, where they are called `data-ad-client` and `data-ad-slot`:

```svelte
<script>
  import { Adsense } from 'svelte-third-parties/google-adsense';
</script>

<Adsense client="ca-pub-XXXXXXXXXXXXXXXX" adSlot="1234567890" responsive="true" style="min-height: 280px" />
```

| Prop         | Type                           | Description                                                                                                         |
| ------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `client`     | `string`                       | Required. Your publisher ID with `ca-pub-` in front.                                                                |
| `adSlot`     | `string`                       | Required. ID of the ad unit.                                                                                        |
| `format`     | `string`                       | `auto`, `fluid`, or shapes such as `rectangle, horizontal`. Pass `""` for an ad with a fixed size. Default: `auto`. |
| `layout`     | `string`                       | For example `in-article`.                                                                                           |
| `layoutKey`  | `string`                       | The key of an in-feed ad.                                                                                           |
| `responsive` | `boolean \| 'true' \| 'false'` | `true` lets the ad take the full width of a phone, which Google recommends. Default: `'false'`.                     |
| `adTest`     | `string`                       | The `data-adtest` attribute.                                                                                        |
| `fallback`   | `Snippet`                      | Takes the place of the ad when Google has none, and when the script is blocked.                                     |
| `onError`    | `(error: Error) => void`       | Runs when the ad cannot be requested, for example because of a content blocker, but not when Google has none.       |
| `trigger`    | `'idle' \| 'interaction'`      | Loads the script later, see [Load the scripts later](#load-the-scripts-later).                                      |
| `nonce`      | `string`                       | CSP nonce for the script element.                                                                                   |

Other HTML attributes are passed to the `<ins>` element of the ad. An ad with a fixed size takes the size from `style`:

```svelte
<Adsense
  client="ca-pub-XXXXXXXXXXXXXXXX"
  adSlot="1234567890"
  format=""
  style="display: inline-block; width: 300px; height: 250px"
/>
```

- Google shows ads only on a site that it has approved. To [connect your site](https://support.google.com/adsense/answer/7584263), add `<meta name="google-adsense-account" content="ca-pub-XXXXXXXXXXXXXXXX" />` to `src/app.html` or use an `ads.txt` file, because the component adds the script only in the browser. When `src/app.html` already has the script of AdSense, the component uses that one.
- Each component requests one ad, as soon as it has a width. One that your CSS hides on phones requests nothing there.
- The component does not request another ad when its props change. In a layout, or on a page that stays while its content changes, `{#key page.url.pathname}` around it, with `page` from `$app/state`, gives a new ad for each address. Do not use it to refresh ads without an action of the visitor, which the [policies of Google](https://support.google.com/adsense/answer/1346295) forbid.
- Reserve the height with `min-height`, so that the page does not move when the ad appears. Google writes its own size into the `style` of the ad, and `height: auto` into elements around it that have a fixed height. Do not change `style` afterwards, because that removes the size.
- Without a `fallback` the reserved place stays empty when there is no ad. An empty one, `{#snippet fallback()}{/snippet}`, closes it, and the content below moves up. With the setting "Fill empty in-page ads" of AdSense, Google takes care of such a place itself and marks it as `unfill-optimized`. The `fallback` does not appear then.
- Replace all ad units of a page that you have written by hand. Google fills the first `<ins class="adsbygoogle">` that is still empty, which could be one of them in place of the component.

### Consent for ads

For personalized ads in the European Economic Area, the United Kingdom and Switzerland, Google requires a [consent tool that it has certified](https://support.google.com/adsense/answer/13554116). AdSense has one of its own, which you turn on under "Privacy & messaging". This package has no function for that consent. To load nothing before the visitor agrees, render `Adsense` inside `{#if}`, and the `Script` for [Auto ads](#auto-ads) too.

### Auto ads

For Auto ads, turn them on in AdSense and load the script with [`Script`](#other-scripts) in the root layout. `Adsense` uses the same script:

```svelte
<Script
  src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
  crossorigin="anonymous"
/>
```

### Migrating from `@ctrl/react-adsense`

`Adsense` has the same props, apart from these. The same holds for `Adsense.Google` of `react-adsense`.

| React                          | Svelte                                                                |
| ------------------------------ | --------------------------------------------------------------------- |
| `slot`                         | `adSlot`, because Svelte uses `slot` on components for something else |
| `className`                    | `class`                                                               |
| `style={{ minHeight: 280 }}`   | `style="min-height: 280px"`                                           |
| `pageLevelAds`                 | Not available, see [Auto ads](#auto-ads)                              |
| A `key` with the current route | `{#key page.url.pathname}` around the component                       |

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

## Vimeo Embed

`VimeoEmbed` shows the thumbnail of the video and loads the player when it is clicked. The server renders a link to the video. The browser then asks `vimeo.com` for the thumbnail and the title.

```svelte
<script>
  import { VimeoEmbed } from 'svelte-third-parties/vimeo';
</script>

<VimeoEmbed videoid="22439234" params="loop=1" />
```

| Prop        | Type                | Description                                                                                                              |
| ----------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `videoid`   | `string \| number`  | Required. Vimeo video ID.                                                                                                |
| `params`    | `string`            | [Player parameters](https://help.vimeo.com/hc/en-us/articles/12426260232977-About-Player-Parameters) as a query string.  |
| `poster`    | `string`            | URL of an image to show instead of the thumbnail. The browser then does not contact `vimeo.com` before the player loads. |
| `playlabel` | `string`            | Accessible name of the play button. Default: `Play`.                                                                     |
| `title`     | `string`            | Title of the iframe. Default: the title of the video.                                                                    |
| `width`     | `number \| string`  | Numbers are pixels, strings such as `100%` are used as is. By default the video fills its container.                     |
| `height`    | `number \| string`  | Numbers are pixels, strings are used as is. By default it follows the 16:9 aspect ratio.                                 |
| `style`     | `string`            | Styles for the video container, such as `aspect-ratio: 9 / 16` for a vertical video.                                     |
| `events`    | `VimeoPlayerEvents` | Handlers for the events of the player, see below.                                                                        |

Other HTML attributes are passed to the container element.

- The player loads with [`dnt=1`](https://help.vimeo.com/hc/en-us/articles/26080940921361-Vimeo-Player-Cookies), so it sets only the cookies that Vimeo considers essential. Vimeo then does not count the views in its analytics either. To count them, set `params="dnt=0"`.
- An unlisted video needs the hash from its link. For `https://vimeo.com/123456789/abcdef1234`, set `videoid="123456789"` and `params="h=abcdef1234"`.
- On iPhone and iPad, a video that a page starts is often muted. For that reason the player loads there when it comes near the viewport and takes the place of the thumbnail, so that the visitor taps the player itself. A tap before that, or a click in Safari on a Mac, can start the video without sound. The player then shows a button that turns the sound on.

To have the server render the thumbnail too, look it up in a `load` function and pass it as `poster`:

```js
// src/routes/+page.server.js
export async function load({ fetch }) {
  const response = await fetch('https://vimeo.com/api/oembed.json?url=https://vimeo.com/22439234&width=1280');
  const { thumbnail_url } = await response.json();
  return { poster: thumbnail_url };
}
```

Pass `events` to react to the player. The names and values are those of the [Vimeo Player SDK](https://github.com/vimeo/player.js#events), and the second argument is the player. `getPlayer()` returns the player too, for example for a button of your own. It starts the video if the visitor has not done so yet:

```svelte
<script>
  import { VimeoEmbed } from 'svelte-third-parties/vimeo';

  let embed;
  let finished = $state(false);

  async function skipIntro() {
    const player = await embed.getPlayer();
    await player.setCurrentTime(15);
  }
</script>

<VimeoEmbed bind:this={embed} videoid="22439234" events={{ ended: () => (finished = true) }} />

<button onclick={skipIntro}>Skip the intro</button>
{#if finished}<a href="/next">Next lesson</a>{/if}
```

- The SDK is loaded from `player.vimeo.com`, only when you use `events` or `getPlayer()`. To type the player, install `@vimeo/player`.
- When a content blocker stops the SDK, the video still plays, but without events, and `getPlayer()` rejects.

## X posts

`Tweet` shows a post of [X](https://x.com), formerly Twitter. The server renders a link to the post. The script of X and the post load when it comes near the viewport.

```svelte
<script>
  import { Tweet } from 'svelte-third-parties/x';
</script>

<Tweet id="20" theme="dark" />
```

| Prop           | Type                            | Description                                                                                                                      |
| -------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | `string`                        | Required. The number at the end of the URL of the post. Write it as a string, because it is too large for a number.              |
| `theme`        | `'light' \| 'dark'`             | Default: `light`.                                                                                                                |
| `conversation` | `'none'`                        | Leaves out the post that this one answers.                                                                                       |
| `cards`        | `'hidden'`                      | Leaves out photos, videos and link previews.                                                                                     |
| `align`        | `'left' \| 'center' \| 'right'` | Position in the container.                                                                                                       |
| `width`        | `number`                        | Maximum width in pixels, from 250 to 550.                                                                                        |
| `lang`         | `string`                        | [Language code](https://docs.x.com/x-for-websites/supported-languages) for the texts around the post.                            |
| `dnt`          | `boolean`                       | Asks X not to use the visit for personalized suggestions and ads. Default: `true`.                                               |
| `fallback`     | `Snippet`                       | Takes the place of the link.                                                                                                     |
| `onLoad`       | `() => void`                    | Runs when the post is there.                                                                                                     |
| `onError`      | `(error: Error) => void`        | Runs when the script fails to load, for example because of a content blocker, and when the post does not exist or is not public. |
| `nonce`        | `string`                        | Nonce for the script element.                                                                                                    |

Other HTML attributes are passed to the container element.

- The link stays when the post cannot be shown. To keep the words of the post in your page, also for search engines, quote them in `fallback`. Leave out the class `twitter-tweet` there, because X replaces every element that has it.
- The component keeps 225 pixels free, the height of a short post. For a longer one set the height that it has in your page, for example `style="min-height: 465px"`.
- `react-tweet` has the same `id`, `fallback` and `onError`. It draws the post itself from data of X, while this component shows the official embed. `components`, `apiUrl` and `fetchOptions` are not available.

## Instagram posts

`InstagramEmbed` shows a public post, reel or profile of [Instagram](https://www.instagram.com). The server renders a link to it. The post loads when it comes near the viewport, and needs no script of Instagram.

```svelte
<script>
  import { InstagramEmbed } from 'svelte-third-parties/instagram';
</script>

<InstagramEmbed url="https://www.instagram.com/p/C3Sk6d2MTjI/" captioned />
```

| Prop        | Type                     | Description                                                                                                          |
| ----------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `url`       | `string`                 | Required. The address of the post, reel or profile, as you copy it from the browser, with `https://`.                |
| `captioned` | `boolean`                | Shows the text of the post as well.                                                                                  |
| `width`     | `number \| string`       | A number is used as pixels, a string such as `100%` as is. By default the post fills its container up to 540 pixels. |
| `height`    | `number \| string`       | The post scrolls in this height. By default the element is as high as the post.                                      |
| `linkText`  | `string`                 | Text of the link. Default: `View post on Instagram`.                                                                 |
| `fallback`  | `Snippet`                | Takes the place of the link.                                                                                         |
| `title`     | `string`                 | Title of the iframe for screen readers. Default: `Instagram post`.                                                   |
| `onLoad`    | `() => void`             | Runs when the post is there.                                                                                         |
| `onError`   | `(error: Error) => void` | Runs when Instagram does not show the post, for example because it is gone, not public or blocked.                   |

Other HTML attributes are passed to the container element.

- Stories and the links of the share button, which contain `/share/`, cannot be embedded. For them the link stays, and `onError` runs when the component comes near the viewport. Open a `/share/` link in a browser and use the address that you see there instead. For a profile that does not exist Instagram shows a page of its own, so `onError` does not run.
- The link stays when the post cannot be shown. To keep the words of the post in your page, also for search engines, quote them in `fallback`.
- The component keeps the height free that a post with a photo or video in 4:5 has without its text. The page moves when a post with `captioned`, a profile or an older square photo appears in view. For a higher one set the height that it has in your page, for example `style="min-height: 1000px"`.
- The post comes from Instagram, which sets a cookie. To load nothing before the visitor agrees, render the component inside `{#if}`, with a link of your own in `{:else}`.
- `react-social-media-embed` has the same `url`, `captioned`, `width`, `height` and `linkText`. There the post fills its container at any width, which `width="100%"` does here. `fallback` takes the place of its `placeholder` props. The props for its script, such as `scriptLoadDisabled` and `retryDelay`, are not available.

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

## Interactive Google Maps

`svelte-third-parties/google-maps` draws maps with your own markers and info windows and completes addresses, using the [Maps JavaScript API](https://developers.google.com/maps/documentation/javascript). The components have the same names and props as those of [`@vis.gl/react-google-maps`](https://visgl.github.io/react-google-maps/), and there are a `MarkerClusterer` and a field for addresses, [`PlaceAutocomplete`](#placeautocomplete), in addition. To show one place without content of your own, [`GoogleMapsEmbed`](#google-maps-embed) and [`StaticMap`](#staticmap) are lighter.

```svelte
<script>
  import { APIProvider, AdvancedMarker, InfoWindow, Map } from 'svelte-third-parties/google-maps';

  const station = { lat: 35.681, lng: 139.767 };
  let marker = $state.raw();
  let open = $state(false);
</script>

<APIProvider apiKey="XYZ">
  <Map defaultCenter={station} defaultZoom={14} mapId="MAP_ID" style="height: 400px">
    <AdvancedMarker position={station} title="Tokyo Station" onClick={() => (open = true)} bind:marker />
    {#if open}
      <InfoWindow anchor={marker} onClose={() => (open = false)}>Tokyo Station</InfoWindow>
    {/if}
  </Map>
</APIProvider>
```

The map fills its parent, so give it or its parent a height. Markers need a [map ID](https://developers.google.com/maps/documentation/javascript/map-ids/get-map-id). While you try things out, `DEMO_MAP_ID` works too.

The API loads and the map is created when it comes near the viewport. Google charges for each map that is created, so a map that nobody scrolls to costs nothing. Use `loading="eager"` for a map above the fold.

### `APIProvider`

| Prop                 | Type                       | Description                                                                                                                                       |
| -------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apiKey`             | `string`                   | Required. Your API key. It is visible to visitors, so restrict it to your site.                                                                   |
| `language`           | `string`                   | Language of the labels and controls. By default Google uses the language of the browser.                                                          |
| `region`             | `string`                   | Region, as a two-letter code.                                                                                                                     |
| `version`            | `string`                   | [Version](https://developers.google.com/maps/documentation/javascript/versions) of the API, such as `weekly` or `quarterly`.                      |
| `libraries`          | `string[]`                 | Libraries to load together with the API. The components load what they need by themselves.                                                        |
| `authReferrerPolicy` | `'origin'`                 | Sends only the origin of the page to Google when it checks the key.                                                                               |
| `channel`            | `number`                   | Number from 0 to 999 that separates the usage in the reports of Google.                                                                           |
| `nonce`              | `string`                   | Nonce for the script element.                                                                                                                     |
| `onLoad`             | `() => void`               | Runs when the API has loaded.                                                                                                                     |
| `onError`            | `(error: unknown) => void` | Runs when the API fails to load, for example because of a content blocker, and when Google does not accept the key or refuses to look for places. |

A page loads the API only once. The options of the `APIProvider` whose map or field loads it first apply to all of them until the next full page load.

### `Map`

| Prop                                                            | Type                           | Description                                                                                                    |
| --------------------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `defaultCenter`, `defaultZoom`, `defaultHeading`, `defaultTilt` | `{ lat, lng }`, `number`       | Where the map starts.                                                                                          |
| `defaultBounds`                                                 | `{ north, south, east, west }` | Area to show at the start instead. It also takes a `padding` in pixels.                                        |
| `center`, `zoom`, `heading`, `tilt`                             | `{ lat, lng }`, `number`       | The map moves there each time the value changes. The visitor can still move it.                                |
| `mapId`                                                         | `string`                       | Map ID, which markers need.                                                                                    |
| `colorScheme`                                                   | `string`                       | `LIGHT`, `DARK` or `FOLLOW_SYSTEM`. A change creates the map again, which Google charges for, as with `mapId`. |
| `loading`                                                       | `'lazy' \| 'eager'`            | Default: `lazy`. Use `eager` when the map is above the fold.                                                   |
| `placeholder`                                                   | `Snippet`                      | Shown until the map exists, also when it fails to load and when Google does not accept the key.                |
| `id`                                                            | `string`                       | The `id` of the element, and the name of the map in `useMap(id)`.                                              |
| `class`, `style`                                                | `string`                       | For the element around the map. The class must be in global CSS.                                               |

The other [options of the API](https://developers.google.com/maps/documentation/javascript/reference/map#MapOptions), such as `gestureHandling` and `disableDefaultUI`, are props too.

The handlers are `onClick`, `onDblclick`, `onContextmenu`, `onMousemove`, `onMouseover`, `onMouseout`, `onDragstart`, `onDrag`, `onDragend`, `onCameraChanged`, `onBoundsChanged`, `onCenterChanged`, `onZoomChanged`, `onHeadingChanged`, `onTiltChanged`, `onIdle`, `onTilesLoaded`, `onProjectionChanged`, `onMapTypeIdChanged`, `onRenderingTypeChanged`, `onMapCapabilitiesChanged` and `onIsFractionalZoomEnabledChanged`. They get an event with `map` and `detail`. For the mouse, `detail` has `latLng` and `placeId`, and for the camera `center`, `zoom`, `bounds`, `heading` and `tilt`. To keep your state in step with the map, write the camera back:

```svelte
<Map {center} {zoom} onCameraChanged={({ detail }) => ({ center, zoom } = detail)} />
```

### `AdvancedMarker` and `Pin`

| Prop                                                     | Type                    | Description                                                                                                                                |
| -------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `position`                                               | `{ lat, lng }`          | Position of the marker.                                                                                                                    |
| `title`                                                  | `string`                | Accessible name, also shown as a tooltip.                                                                                                  |
| `children`                                               | `Snippet`               | Your own content in place of the pin. `class` and `style` apply to its element.                                                            |
| `onClick`                                                | `(event) => void`       | Runs on a click and on the Enter key. It makes the marker a button.                                                                        |
| `onDragStart`, `onDrag`, `onDragEnd`                     | `(event) => void`       | They make the marker draggable. `event.latLng` is the new position.                                                                        |
| `onMouseEnter`, `onMouseLeave`, `onKeyDown`, `onKeyUp`   | `(event) => void`       | Events of the element.                                                                                                                     |
| `draggable`, `clickable`                                 | `boolean`               | Set them to override what the handlers imply.                                                                                              |
| `zIndex`, `anchorLeft`, `anchorTop`, `collisionBehavior` | `number`, `string`      | [Options of the API](https://developers.google.com/maps/documentation/javascript/reference/advanced-markers#AdvancedMarkerElementOptions). |
| `marker`                                                 | `AdvancedMarkerElement` | The marker itself, for `bind:marker`.                                                                                                      |

Google does not support buttons, links and fields inside of a marker with an `onClick`: the marker takes the focus and the Enter key. Put them in an `InfoWindow`, where the keyboard works.

`Pin` changes the look of the default pin. It takes `background`, `borderColor`, `glyphColor`, `glyphText`, `glyphSrc` and `scale`:

```svelte
<AdvancedMarker position={station}><Pin background="#0f9d58" borderColor="#006425" glyphText="A" /></AdvancedMarker>
```

### `MarkerClusterer`

`MarkerClusterer` puts markers that are close to each other into one cluster, with [`@googlemaps/markerclusterer`](https://github.com/googlemaps/js-markerclusterer). A click on a cluster zooms in on its markers. The page downloads that library only when it renders this component.

```svelte
<MarkerClusterer algorithmOptions={{ radius: 80 }}>
  {#each stations as station (station.id)}
    <AdvancedMarker position={station.position} title={station.name} />
  {/each}

  {#snippet cluster({ count })}
    <span class="cluster">{count} stations</span>
  {/snippet}
</MarkerClusterer>
```

| Prop               | Type                               | Description                                                                                                                                                                                  |
| ------------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`         | `Snippet`                          | The `AdvancedMarker`s.                                                                                                                                                                       |
| `cluster`          | `Snippet<[Cluster, ClusterStats]>` | Your own content in place of the circle with the number. The first parameter has `count`, `position` and `markers`.                                                                          |
| `onClusterClick`   | `(event, cluster, map) => void`    | Runs in place of zooming in.                                                                                                                                                                 |
| `algorithmOptions` | `object`                           | `radius` in pixels (default: 60), `maxZoom`, the last zoom with clusters (default: 16), `minPoints` and the other [options of supercluster](https://github.com/mapbox/supercluster#options). |
| `renderer`         | `Renderer`                         | An object that creates the marker of a cluster, for code that you already have. `cluster` takes precedence.                                                                                  |
| `clusterer`        | `MarkerClusterer`                  | The clusterer itself, for `bind:clusterer`.                                                                                                                                                  |

- The default cluster has an English name for screen readers, `Cluster of 3 markers`. Use `cluster` to write it in the language of the page.
- An `InfoWindow` closes when its marker goes into a cluster.
- While the visitor drags a marker, the clusters stay as they are. They are drawn again when the marker is dropped.
- For another algorithm, create the clusterer of the library yourself with [`useMap`](#usemap).

### `InfoWindow`

| Prop            | Type                    | Description                                                                        |
| --------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| `anchor`        | `AdvancedMarkerElement` | The marker that the window points to, from its `bind:marker`.                      |
| `position`      | `{ lat, lng }`          | Position of a window without a marker.                                             |
| `children`      | `Snippet`               | Content. `class` and `style` apply to its element.                                 |
| `headerContent` | `string \| Snippet`     | Header of the window.                                                              |
| `onClose`       | `() => void`            | Runs when the window closes. Remove the component here, so that it can open again. |
| `onCloseClick`  | `() => void`            | Runs when the visitor uses the close button.                                       |
| `shouldFocus`   | `boolean`               | Moves the focus into the window when it opens.                                     |
| `pixelOffset`   | `[number, number]`      | Distance from the anchor in pixels, to the right and down.                         |

The other [options of the API](https://developers.google.com/maps/documentation/javascript/reference/info-window#InfoWindowOptions), such as `maxWidth` and `disableAutoPan`, are props too. Put the window next to the marker, not inside of it.

### `Circle`, `Polygon`, `Polyline` and `Rectangle`

```svelte
<script>
  import { Circle, Polygon } from 'svelte-third-parties/google-maps';

  const station = { lat: 35.681, lng: 139.767 };
  let area = $state.raw([
    { lat: 35.689, lng: 139.76 },
    { lat: 35.689, lng: 139.774 },
    { lat: 35.684, lng: 139.767 }
  ]);
</script>

<Circle center={station} radius={300} fillColor="#0f9d58" strokeWeight={1} />
<Polygon paths={area} onPathsChanged={([path]) => (area = path)} />
```

| Component   | Geometry                                      | Handler for changes                                  | The shape itself |
| ----------- | --------------------------------------------- | ---------------------------------------------------- | ---------------- |
| `Circle`    | `center`, `radius` in meters                  | `onCenterChanged(center)`, `onRadiusChanged(radius)` | `bind:circle`    |
| `Polygon`   | `paths`: one path, or several to leave a hole | `onPathsChanged(paths)`                              | `bind:polygon`   |
| `Polyline`  | `path`                                        | `onPathChanged(path)`                                | `bind:polyline`  |
| `Rectangle` | `bounds`: `{ north, south, east, west }`      | `onBoundsChanged(bounds)`                            | `bind:rectangle` |

The shape follows each change of its geometry. With `default` in front, as in `defaultCenter` and `defaultPaths`, the value only sets the start. For a path in the [encoded form](https://developers.google.com/maps/documentation/utilities/polylinealgorithm) that the Routes API returns, use `encodedPath` or `encodedPaths`.

A handler for changes lets the visitor drag the shape and edit its points or size. `onCenterChanged` alone is for dragging only, and `onRadiusChanged` alone shows handles for the size and the center. Set `draggable` or `editable` to `false` to rule one of them out. The handlers of `Circle` and `Rectangle` also run when a prop changes the shape, those for paths do not. A handler for paths runs when the visitor moves the shape or a point, and when your own code changes a point with a call such as `polygon.getPath().setAt()`.

The other handlers are `onClick`, `onDblClick`, `onContextMenu`, `onMouseDown`, `onMouseMove`, `onMouseUp`, `onMouseOver` and `onMouseOut` for the pointer, and `onDragStart`, `onDrag` and `onDragEnd` for dragging. Clicks go through to the map unless the shape is draggable or has a handler for the pointer. Set `clickable` to change this.

The other [options of the API](https://developers.google.com/maps/documentation/javascript/reference/polygon), such as `fillColor`, `strokeWeight` and `zIndex`, are props too.

### `MapControl`

`MapControl` puts your own elements between the controls of Google. `position` is one of the [`ControlPosition`](https://developers.google.com/maps/documentation/javascript/reference/control#ControlPosition) constants. `class` and `style` apply to the element around the content.

```svelte
<MapControl position={ControlPosition.TOP_RIGHT}>
  <button onclick={() => (open = true)}>Show the station</button>
</MapControl>
```

### `useMap`

`useMap()` gives a component inside of `Map` access to the [map itself](https://developers.google.com/maps/documentation/javascript/reference/map#Map), for everything that has no component here. `current` is `undefined` until the map exists. Outside of the map, but inside of `APIProvider`, `useMap(id)` finds a map by its `id`, and `useMap()` the map that has none.

```svelte
<!-- Traffic.svelte, for use inside of Map -->
<script>
  import { useMap } from 'svelte-third-parties/google-maps';

  const map = useMap();

  $effect(() => {
    if (!map.current) return;
    const traffic = new google.maps.TrafficLayer({ map: map.current });
    return () => traffic.setMap(null);
  });
</script>
```

The package brings the types of `google.maps`.

### `PlaceAutocomplete`

`PlaceAutocomplete` is a text field that completes addresses and names of places. It uses the [field of Google](https://developers.google.com/maps/documentation/javascript/place-autocomplete-element), which brings the list of suggestions, the keyboard controls and the logo that Google asks for. It needs no map. Enable the Places API (New) for the key, besides the Maps JavaScript API.

```svelte
<script>
  import { APIProvider, PlaceAutocomplete } from 'svelte-third-parties/google-maps';

  let address = $state('');
  let place = $state.raw();
</script>

<APIProvider apiKey="XYZ">
  <form method="POST">
    <label for="address">Address</label>
    <PlaceAutocomplete
      id="address"
      name="address"
      includedRegionCodes={['jp']}
      fields={['formattedAddress', 'location']}
      onPlaceSelect={(selected) => (place = selected)}
      bind:value={address}
    />
    <button>Send</button>
  </form>
</APIProvider>
```

First the component shows a plain `<input>` of the same size. The API loads when the field comes near the viewport, and then the field of Google takes its place, but never while the visitor is typing. When a content blocker stops Google, the plain field stays, and the form still works.

| Prop            | Type                     | Description                                                                                                                                                                                          |
| --------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`         | `string`                 | The text of the field, for `bind:value`. It is also what a form sends.                                                                                                                               |
| `fields`        | `string[]`               | [Fields](https://developers.google.com/maps/documentation/javascript/place-class-data-fields) to load for the chosen place, such as `formattedAddress` and `location`.                               |
| `onPlaceSelect` | `(place: Place) => void` | Runs when the visitor has chosen a place and its `fields` have loaded. Without `fields`, the [place](https://developers.google.com/maps/documentation/javascript/reference/place) has only its `id`. |
| `loading`       | `'lazy' \| 'eager'`      | Default: `lazy`. Use `eager` when the field is above the fold.                                                                                                                                       |

`name`, `placeholder`, `maxlength`, `disabled` and `readonly` work as for an `<input>`. Give the field a name with a `<label>` or `aria-label`. The other [options of Google](https://developers.google.com/maps/documentation/javascript/reference/places-widget#PlaceAutocompleteElementOptions) are props too: `includedRegionCodes`, `includedPrimaryTypes`, `locationBias`, `locationRestriction`, `origin`, `requestedLanguage`, `requestedRegion`, `unitSystem`, `description`, `noInputIcon`, `noClearButton`, `futureOpeningBusinessesIncluded`, `pureServiceAreaBusinessesIncluded` and `internalUsageAttributionIds`.

- A form also sends text that the visitor has typed without choosing a place, and `required` has no effect. Check on the server what arrives.
- Google charges for the fields that you load, and some cost more than others, so name only what you need.
- When Google refuses to look for places, for example because the Places API (New) is not enabled, `onError` of `APIProvider` runs.

The class must be in global CSS. For the field of Google it can change the size, `border`, `border-radius`, `background-color`, `color`, `color-scheme` and the font. The rest is reachable with [`::part()`](https://developers.google.com/maps/documentation/javascript/reference/places-widget#PlaceAutocompleteElement-Parts), as in `.address::part(prediction-list)`. The field has the `color-scheme` of the page.

### `useAutocompleteSuggestions`

`useAutocompleteSuggestions` gives you only the data, for a field and a list of your own. Call it in a component inside of `APIProvider`.

```svelte
<!-- AddressSearch.svelte, for use inside of APIProvider -->
<script>
  import { useAutocompleteSuggestions } from 'svelte-third-parties/google-maps';

  let text = $state('');
  let place = $state.raw();

  const search = useAutocompleteSuggestions(
    () => text,
    () => ({ includedRegionCodes: ['jp'] })
  );

  async function choose(suggestion) {
    text = suggestion.placePrediction.text.text;
    place = await search.fetchPlace(suggestion, ['formattedAddress', 'location']);
  }
</script>

<input aria-label="Address" autocomplete="off" bind:value={text} />
{#if search.suggestions.length}
  <ul>
    {#each search.suggestions as suggestion (suggestion.placePrediction.placeId)}
      <li>
        <button type="button" onclick={() => choose(suggestion)}>{suggestion.placePrediction.text.text}</button>
      </li>
    {/each}
  </ul>
  <img src="/google-maps-logo.svg" alt="Google Maps" height="18" />
{/if}
```

The first function returns the text to look for, the second one the [options of the request](https://developers.google.com/maps/documentation/javascript/reference/autocomplete-data#AutocompleteRequest). When a state in them changes, the suggestions follow. The request waits until the text has not changed for 200 milliseconds. Pass `{ debounce: 300 }` as the third argument to change that.

| Result                           | Description                                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `suggestions`                    | The [suggestions](https://developers.google.com/maps/documentation/javascript/reference/autocomplete-data#AutocompleteSuggestion). They stay until the next ones arrive. |
| `isLoading`                      | Whether a request is running.                                                                                                                                            |
| `error`                          | Why the last request failed. `onError` of `APIProvider` runs too.                                                                                                        |
| `fetchPlace(suggestion, fields)` | Loads the fields of the chosen place, and removes the suggestions. The promise rejects when Google refuses.                                                              |
| `resetSession()`                 | Removes the suggestions and starts a new session. Only needed when the visitor finishes without `fetchPlace`.                                                            |

Google puts the requests up to the choice of a place together as one [session](https://developers.google.com/maps/documentation/javascript/place-autocomplete-data#session-tokens) when it charges for them. The function takes care of the sessions. The text of the chosen suggestion, the address and the name of its place are not looked up again when you write them into the field.

Google requires its logo next to suggestions that are not on a Google map. You can [download it](https://developers.google.com/maps/documentation/places/web-service/policies#logo-attribution).

### `useMapsLibrary`

`useMapsLibrary(name)` loads one of the [libraries of the API](https://developers.google.com/maps/documentation/javascript/libraries), also on a page without a map. `current` is `undefined` until it is there.

```svelte
<!-- Distance.svelte, for use inside of APIProvider -->
<script>
  import { useMapsLibrary } from 'svelte-third-parties/google-maps';

  let { from, to } = $props();

  const geometry = useMapsLibrary('geometry');
  const meters = $derived(geometry.current?.spherical.computeDistanceBetween(from, to));
</script>

{#if meters}<p>{Math.round(meters / 1000)} km</p>{/if}
```

### `StaticMap`

`StaticMap` shows a map as an image of the [Maps Static API](https://developers.google.com/maps/documentation/maps-static/overview). It needs no `APIProvider` and no JavaScript, so it also works with `csr = false`. Enable that API for the key.

```svelte
<script>
  import { createStaticMapsUrl, StaticMap } from 'svelte-third-parties/google-maps';

  const url = createStaticMapsUrl({
    apiKey: 'XYZ',
    width: 600,
    height: 300,
    scale: 2,
    center: 'Tokyo Station',
    zoom: 14,
    markers: [{ location: 'Tokyo Station', color: 'red' }]
  });
</script>

<StaticMap {url} alt="Map of the area around Tokyo Station" width="600" height="300" />
```

`createStaticMapsUrl` requires `apiKey`, `width` and `height`. The image has at most 640 × 640 pixels, and `scale: 2` doubles them for sharp screens. It also takes `center`, `zoom`, `format`, `mapType`, `language`, `region`, `mapId`, `markers`, `paths`, `visible` and `style`. A location is `{ lat, lng }` or the name of a place. `center` and `zoom` are not needed when `markers`, `paths` or `visible` say what to show.

`StaticMap` passes other attributes, such as `class` and `onerror`, to the `<img>`. It loads near the viewport, unless you set `loading="eager"`, and is as wide as its parent, unless you set `width`. Say in `alt` what the map shows.

The key is a part of the URL and visible to everyone, so [restrict it](https://developers.google.com/maps/documentation/maps-static/get-api-key#restrict_key) to your website and to this API. A [digital signature](https://developers.google.com/maps/documentation/maps-static/digital-signature) needs a secret: add it to the URL on the server, never in the browser.

### Migrating from `@vis.gl/react-google-maps`

| React                                         | Svelte                                                             |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `className`                                   | `class`                                                            |
| `useAdvancedMarkerRef()`                      | `let marker = $state.raw()` and `bind:marker`                      |
| `const map = useMap()`                        | `const map = useMap()`, then `map.current`                         |
| `useMapsLibrary('places')`                    | `const places = useMapsLibrary('places')`, then `places.current`   |
| `style={{ height: 400 }}`                     | `style="height: 400px"`                                            |
| `controlled`, `reuseMaps`                     | Not available. `center` and `zoom` do not hold the map in place    |
| `polygon` and `polyline` with your own object | The same, when the object is there from the start                  |
| `ref` of a shape                              | `bind:circle`, `bind:polygon`, `bind:polyline` or `bind:rectangle` |
| A path as an `MVCArray`                       | An array of points                                                 |
| `new MarkerClusterer(…)` in an effect         | `MarkerClusterer` around the markers                               |
| `Marker` and 3D maps                          | Not available. Use `AdvancedMarker`, or the API through `useMap()` |

### Migrating from `react-google-autocomplete` and `use-places-autocomplete`

Both use an older API, which Google has not offered to new customers since March 2025. The components here use its successor, so enable the Places API (New) for the key.

| React                                                | Svelte                                                                                                                                                                                                                                                              |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Autocomplete apiKey="…" />`                        | `PlaceAutocomplete` inside of `APIProvider`, which has the `apiKey`                                                                                                                                                                                                 |
| `onPlaceSelected`                                    | `onPlaceSelect`                                                                                                                                                                                                                                                     |
| `options={{ fields }}`                               | `fields`, with the names of the new API: `formattedAddress`, `location`, `displayName`, `addressComponents`. Name them always: nothing is loaded by default                                                                                                         |
| `componentRestrictions: { country: 'jp' }`           | `includedRegionCodes={['jp']}`                                                                                                                                                                                                                                      |
| `types`                                              | `includedPrimaryTypes`, with the [types of the new API](https://developers.google.com/maps/documentation/javascript/place-types). `react-google-autocomplete` looks only for cities when it has no `types`: pass `includedPrimaryTypes={['(cities)']}` to keep that |
| `place.formatted_address`, `place.geometry.location` | `place.formattedAddress`, `place.location`                                                                                                                                                                                                                          |
| `usePlacesWidget`                                    | `PlaceAutocomplete` in place of your `<input>`                                                                                                                                                                                                                      |
| `usePlacesAutocompleteService`                       | `useAutocompleteSuggestions`                                                                                                                                                                                                                                        |
| `usePlacesAutocomplete({ requestOptions })`          | `useAutocompleteSuggestions(() => text, () => requestOptions)`                                                                                                                                                                                                      |
| `setValue(text, false)`, `clearSuggestions()`        | Not needed after `fetchPlace`                                                                                                                                                                                                                                       |
| `suggestions.data`, `description`                    | `search.suggestions`, `placePrediction.text.text`                                                                                                                                                                                                                   |
| `getGeocode`, `getLatLng`, `getDetails`              | `search.fetchPlace(suggestion, ['location'])`                                                                                                                                                                                                                       |

## Leaflet maps

`svelte-third-parties/leaflet` draws maps with [Leaflet](https://leafletjs.com/). It needs no key of its own and shows the map tiles of any provider. The components have the same names and props as those of [`react-leaflet`](https://react-leaflet.js.org/) 5. Install Leaflet 1.9 next to this package, and its types for TypeScript:

```sh
npm install leaflet
npm install --save-dev @types/leaflet
```

```svelte
<script>
  import { MapContainer, Marker, Popup, TileLayer } from 'svelte-third-parties/leaflet';

  const station = [35.681, 139.767];
  const url = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const attribution = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
</script>

<MapContainer center={station} zoom={14} style="height: 400px">
  <TileLayer {url} {attribution} />
  <Marker position={station} alt="Tokyo Station">
    <Popup>Tokyo Station</Popup>
  </Marker>
</MapContainer>
```

- The map fills its parent, so give it or its parent a height.
- Write the `url` of the tiles in the script. In the markup of Svelte `{z}` would be an expression.
- Leaflet and the images of its pins load when the map comes near the viewport. Its CSS is part of the CSS of your page. Use `loading="eager"` for a map above the fold.
- The page is rendered on the server as usual, with the `placeholder` in place of the map.
- Volunteers run the tile server of OpenStreetMap. Read its [usage policy](https://operations.osmfoundation.org/policies/tiles/) before you use it on a site with many visitors. Other providers give you a URL with a key.

### `MapContainer`

| Prop                      | Type                       | Description                                                                                                                         |
| ------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `center`, `zoom`          | `[lat, lng]`, `number`     | The map moves there each time the value changes. The visitor can still move it.                                                     |
| `bounds`, `boundsOptions` | `[[lat, lng], [lat, lng]]` | Area to show in place of `center` and `zoom`, with the [options](https://leafletjs.com/reference.html#fitbounds-options) for it.    |
| `eventHandlers`           | `object`                   | Handlers for the [events of the map](https://leafletjs.com/reference.html#map-event) by their names, such as `click` and `moveend`. |
| `whenReady`               | `() => void`               | Runs when the map shows a place for the first time.                                                                                 |
| `crs`                     | `string \| CRS`            | [Coordinate system](https://leafletjs.com/reference.html#crs), such as `Simple` for a floor plan or the map of a game.              |
| `loading`                 | `'lazy' \| 'eager'`        | Default: `lazy`. Use `eager` when the map is above the fold.                                                                        |
| `placeholder`             | `Snippet`                  | Shown until the map exists.                                                                                                         |
| `aria-label`              | `string`                   | Name of the map for screen readers. It makes the map a region of the page.                                                          |
| `id`, `class`, `style`    | `string`                   | For the element of the map. The class must be in global CSS.                                                                        |
| `map`                     | `Map`                      | The [map itself](https://leafletjs.com/reference.html#map), for `bind:map`.                                                         |

The other [options of Leaflet](https://leafletjs.com/reference.html#map-option), such as `scrollWheelZoom` and `maxBounds`, are props too. They apply when the map is created. To change one later, use `{#key}` or a method of the map. The map loads the missing tiles by itself when the size of its element changes.

To keep your state in step with the map, write its place back:

```svelte
<MapContainer
  {center}
  {zoom}
  eventHandlers={{
    moveend: ({ target }) => {
      center = target.getCenter();
      zoom = target.getZoom();
    }
  }}
/>
```

### `TileLayer`

`TileLayer` takes `url` and the [options of Leaflet](https://leafletjs.com/reference.html#tilelayer), such as `maxZoom` and `subdomains`. It follows `url`, `opacity`, `zIndex` and `attribution`. `attribution` is HTML, which most providers require. `eventHandlers` and `bind:tileLayer` work as in the other components.

For the maps of a [WMS](https://leafletjs.com/reference.html#tilelayer-wms) server use `WMSTileLayer`. It also takes `layers`, `styles`, `format`, `transparent` and `version`, and further parameters for the server in `params`. It follows them too, apart from `version`:

```svelte
<WMSTileLayer {url} layers="rain" format="image/png" transparent params={{ time }} />
```

### `Marker`

| Prop            | Type                        | Description                                                                                                                                                                     |
| --------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `position`      | `[lat, lng]`                | Position of the marker.                                                                                                                                                         |
| `icon`          | `Snippet \| object \| Icon` | Your own content in place of the pin, or the options for an [`Icon`](https://leafletjs.com/reference.html#icon) or a [`DivIcon`](https://leafletjs.com/reference.html#divicon). |
| `draggable`     | `boolean`                   | Lets the visitor drag the marker.                                                                                                                                               |
| `opacity`       | `number`                    | Default: 1.                                                                                                                                                                     |
| `zIndexOffset`  | `number`                    | Puts the marker in front of others, for example with 1000.                                                                                                                      |
| `alt`, `title`  | `string`                    | Name of the pin for screen readers, and its tooltip in the browser.                                                                                                             |
| `eventHandlers` | `object`                    | Handlers for the [events of the marker](https://leafletjs.com/reference.html#marker-event), such as `click` and `dragend`.                                                      |
| `children`      | `Snippet`                   | The `Popup` and the `Tooltip` of the marker.                                                                                                                                    |
| `marker`        | `Marker`                    | The [marker itself](https://leafletjs.com/reference.html#marker), for `bind:marker`.                                                                                            |

The first five props can change at any time. The other [options of Leaflet](https://leafletjs.com/reference.html#marker-option) are props too.

A snippet shows your own content, whose center is at the position. For an image, pass its options. `iconAnchor` is the point of the image that is at the position:

```svelte
<Marker position={station}>
  {#snippet icon()}<span class="price">¥ 1,200</span>{/snippet}
  <Popup>Room for two</Popup>
</Marker>

<Marker position={hotel} icon={{ iconUrl: '/hotel.svg', iconSize: [30, 40], iconAnchor: [15, 40] }} alt="Hotel" />
```

Buttons, links and fields belong in a `Popup`: the marker itself takes the focus and opens the popup with the Enter key.

### `Popup` and `Tooltip`

In a `Marker` the popup opens on a click, and the tooltip when the pointer is over the marker or the marker has the focus. Their content is rendered only while they are open, and they follow its size.

In a [shape](#shapes), an image, `GeoJSON` or a `FeatureGroup` they work in the same way. Outside of these they open at their `position`, and again each time it changes. The handler `remove` tells when a popup has closed:

```svelte
<Popup position={place} eventHandlers={{ remove: () => (place = undefined) }}>Here</Popup>
```

The options of the [popup](https://leafletjs.com/reference.html#popup-option), such as `maxWidth` and `autoClose`, and those of the [tooltip](https://leafletjs.com/reference.html#tooltip-option), such as `permanent` and `direction`, are props. They apply when the component is created. To open a popup from your code, call `marker.openPopup()` with `bind:marker`. To open it from the start, use the `add` event:

```svelte
<Marker position={station} eventHandlers={{ add: ({ target }) => target.openPopup() }}>
  <Popup>Tokyo Station</Popup>
</Marker>
```

### `ZoomControl`, `ScaleControl` and `AttributionControl`

The map has the buttons for the zoom and the attribution already. To put the buttons into another corner, turn off those of the map:

```svelte
<MapContainer center={station} zoom={14} zoomControl={false} style="height: 400px">
  <ZoomControl position="bottomright" />
  <ScaleControl imperial={false} />
</MapContainer>
```

They follow `position`. Their other [options](https://leafletjs.com/reference.html#control-zoom) apply when they are created. With `attributionControl={false}` and `<AttributionControl prefix={false} />` the attribution has no link to Leaflet.

### Shapes

`Circle`, `CircleMarker`, `Polyline`, `Polygon` and `Rectangle` draw on the map. A `Popup` and a `Tooltip` in them belong to the shape:

```svelte
<Circle center={station} radius={300} pathOptions={{ color: 'green' }}>
  <Popup>300 m around the station</Popup>
</Circle>

<Polyline positions={route} weight={5} dashArray="8" />
```

| Component      | Its place                  | Description                                                                                         |
| -------------- | -------------------------- | --------------------------------------------------------------------------------------------------- |
| `Circle`       | `center`, `radius`         | The radius is in meters.                                                                            |
| `CircleMarker` | `center`, `radius`         | The radius is in pixels and stays the same at every zoom.                                           |
| `Polyline`     | `positions`                | A list of points, or a list of lines.                                                               |
| `Polygon`      | `positions`                | A list of corners. A list of lists has the outline and then the holes, or several areas one deeper. |
| `Rectangle`    | `[[lat, lng], [lat, lng]]` | Two opposite corners, as `bounds`.                                                                  |

The [look](https://leafletjs.com/reference.html#path), such as `color`, `weight`, `fillOpacity` and `dashArray`, goes into `pathOptions` or into props of the same names. `pathOptions` comes first when both have a value. The place and the look can change at any time, also when you change an array of `$state` in place. An option that you take away returns to its default. `className`, `pane` and the other options apply when the shape is created.

### `GeoJSON`

`GeoJSON` shows the points, lines and areas of a [GeoJSON](https://geojson.org/) object. `data` can come later, and a new object takes the place of the former one:

```svelte
<script>
  import { GeoJSON, MapContainer, Popup } from 'svelte-third-parties/leaflet';

  let { data } = $props();
  let selected = $state.raw();
</script>

<MapContainer center={[36, 138]} zoom={5} style="height: 400px">
  <GeoJSON
    data={data.prefectures}
    style={(feature) => ({ color: feature === selected ? 'red' : 'gray' })}
    eventHandlers={{ click: ({ propagatedFrom }) => (selected = propagatedFrom.feature) }}
  >
    <Popup>{selected?.properties.name}</Popup>
  </GeoJSON>
</MapContainer>
```

- `style` is a look or a function that returns one for a feature. The function can read your state, and the features follow it.
- Keep the data in `$state.raw()`. The component looks for a new object, not for changes in it.
- `pointToLayer`, `onEachFeature`, `filter` and the other [options](https://leafletjs.com/reference.html#geojson-option) apply when features are added. When `style` changes, Leaflet starts anew with it, so a look from `onEachFeature` is gone then.

### `ImageOverlay`, `VideoOverlay` and `SVGOverlay`

They cover the area between two opposite corners, and follow `bounds`, `opacity` and `zIndex`:

```svelte
<ImageOverlay url="/plan.png" bounds={area} alt="Plan of the park" />

<VideoOverlay url="/clouds.mp4" bounds={area} muted play={isPlaying} />

<SVGOverlay bounds={area} attributes={{ viewBox: '0 0 100 100' }}>
  <circle cx="50" cy="50" r="40" fill={color} />
</SVGOverlay>
```

- `ImageOverlay` follows `url`, and shows `errorOverlayUrl` when the image cannot load.
- `VideoOverlay` takes one address or a list with several formats, and follows a new address. It plays from the start and again at the end, unless you set `autoplay={false}` or `loop={false}`. Browsers start it only with `muted`. `play` starts and stops it.
- The children of `SVGOverlay` are the content of the `<svg>`, and `attributes` its attributes.
- Set `interactive` to get events such as `click`. An image or video with a `Popup` or `Tooltip` in it does so by itself.

### `LayerGroup`, `FeatureGroup` and `LayersControl`

`LayersControl` adds a button with which visitors choose the map and what it shows. Each entry holds one layer, and a `LayerGroup` makes one of several:

```svelte
<LayersControl>
  <LayersControl.BaseLayer name="Map" checked>
    <TileLayer url={mapUrl} {attribution} />
  </LayersControl.BaseLayer>
  <LayersControl.BaseLayer name="Photo">
    <TileLayer url={photoUrl} {attribution} />
  </LayersControl.BaseLayer>
  <LayersControl.Overlay name="Stations" checked={showStations}>
    <LayerGroup>
      {#each stations as { id, name, position } (id)}
        <Marker {position} alt={name}><Popup>{name}</Popup></Marker>
      {/each}
    </LayerGroup>
  </LayersControl.Overlay>
</LayersControl>
```

- The choice of the visitor stays until `checked` changes. The events `baselayerchange`, `overlayadd` and `overlayremove` of `MapContainer` tell it.
- `name` is HTML and applies when the entry is created. Escape text that comes from users.
- `LayersControl` follows `position` and `collapsed`. `collapsed={false}` keeps the list open.
- A `Popup` or `Tooltip` with a `position` in a `LayerGroup` shows and hides together with the group.

`FeatureGroup` gives the shapes in it a common look with `pathOptions`, which their own options can change. A `Popup` or `Tooltip` directly in it belongs to each of its layers, and its `eventHandlers` get the events of all of them.

### `Pane`

A `Pane` decides what covers what. With a `z-index` of 450 the names of these tiles lie above the shapes, which have 400, and below the pins, which have 600:

```svelte
<Pane name="labels" style="z-index: 450; pointer-events: none">
  <TileLayer url={labelsUrl} />
</Pane>
```

`name` has to be unique in the map. `class` and `style` can change. Popups and tooltips in a `Pane` lie in it too, unless they have a `pane` of their own, such as `pane="popupPane"`.

### `useMap`, `useMapEvent` and `useMapEvents`

They give a component inside of `MapContainer` the [map itself](https://leafletjs.com/reference.html#map). `useMapEvents` also listens to events while the component is there, and `useMapEvent(type, handler)` to a single one:

```svelte
<!-- Place.svelte, for use inside of MapContainer -->
<script>
  import { Marker, useMapEvents } from 'svelte-third-parties/leaflet';

  let position = $state.raw();
  const map = useMapEvents({
    click: ({ latlng }) => {
      position = latlng;
      map.panTo(latlng);
    }
  });
</script>

{#if position}
  <Marker {position} alt="Chosen place" />
{/if}
```

### Leaflet in your own code

Leaflet 1.9 does not run on the server. With `import L from 'leaflet'` in a component, a page that is rendered on the server gives an error 500. The components do without it: icons are plain options, and `crs` takes a name. For plugins, controls of your own and everything else that has no component here, import Leaflet in `onMount`:

```svelte
<!-- Legend.svelte, for use inside of MapContainer -->
<script>
  import { onMount } from 'svelte';
  import { useMap } from 'svelte-third-parties/leaflet';

  const map = useMap();
  let legend;

  onMount(() => {
    let control;
    let removed = false;
    import('leaflet').then(({ Control }) => {
      if (removed) return;
      control = new Control({ position: 'bottomleft' });
      control.onAdd = () => legend;
      control.addTo(map);
    });
    return () => {
      removed = true;
      control?.remove();
    };
  });
</script>

<div hidden>
  <p bind:this={legend}>Green: open today</p>
</div>
```

When a page needs `L` in many places, turn off the rendering on the server for it with `export const ssr = false;` in its `+page.js`. Then the usual import works, and the components take objects of Leaflet too, such as `icon={new L.Icon({ … })}`.

### Migrating from `react-leaflet`

| React                                                                       | Svelte                                                                                                                                                                     |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `import 'leaflet/dist/leaflet.css'`, code that repairs `L.Icon.Default`     | Not needed                                                                                                                                                                 |
| `dynamic(() => import('./Map'), { ssr: false })`                            | Not needed, unless your own code imports Leaflet, see [above](#leaflet-in-your-own-code)                                                                                   |
| `url="https://…/{z}/{x}/{y}.png"`                                           | A string in the script, passed as `{url}`                                                                                                                                  |
| `className` of `MapContainer` and `Pane`                                    | `class`. The option `className` of the other components stays                                                                                                              |
| `style={{ height: 400 }}`                                                   | `style="height: 400px"`                                                                                                                                                    |
| `ref`                                                                       | `bind:map`, `bind:marker`, `bind:popup` and so on, with `$state.raw()`. The name is that of the component, as in `bind:circleMarker`, `bind:geoJSON` and `bind:svgOverlay` |
| `center`, `zoom` and `bounds`, which only set the start                     | The map also follows their changes. Pass a constant when it should not                                                                                                     |
| `icon={new L.Icon({ … })}`, `icon={L.divIcon({ html: renderToString(…) })}` | `icon={{ … }}`, a snippet named `icon`                                                                                                                                     |
| The map is created at once                                                  | It is created near the viewport, unless you set `loading="eager"`                                                                                                          |
| `useMapEvents` with handlers that change                                    | It keeps the handlers of the first call. They can read your state at any time                                                                                              |
| `GeoJSON` with a `key` that changes with `data`                             | The `key` is not needed. `data` and `style` follow your state                                                                                                              |

## Google reCAPTCHA

`ReCAPTCHA` protects a form with the checkbox of [reCAPTCHA](https://docs.cloud.google.com/recaptcha/docs/instrument-web-pages-with-checkbox), or without one. It has the name and the props of [`react-google-recaptcha`](https://github.com/dozoisch/react-google-recaptcha). For a key that gives a score (reCAPTCHA v3), see [With a score](#with-a-score).

```svelte
<script>
  import { enhance } from '$app/forms';
  import { ReCAPTCHA } from 'svelte-third-parties/google-recaptcha';

  let recaptcha;
  let token = $state(null);
</script>

<form
  method="POST"
  use:enhance={() =>
    async ({ update }) => {
      await update();
      recaptcha?.reset();
      token = null;
    }}
>
  <input name="email" type="email" required />
  <ReCAPTCHA bind:this={recaptcha} sitekey="XYZ" enterprise onChange={(value) => (token = value)} />
  <button disabled={!token}>Send</button>
</form>
```

The widget adds the token to the form as `g-recaptcha-response`. A token means nothing until your server has checked it, which works once and within two minutes. That is why the example calls `reset()` after each answer.

```js
// +page.server.js
import { fail } from '@sveltejs/kit';
import { verifyReCaptchaToken } from 'svelte-third-parties/google-recaptcha/server';
import { GOOGLE_API_KEY, GOOGLE_PROJECT_ID } from '$app/env/private';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const result = await verifyReCaptchaToken({
      projectId: GOOGLE_PROJECT_ID,
      apiKey: GOOGLE_API_KEY,
      siteKey: 'XYZ',
      token: data.get('g-recaptcha-response')
    });
    if (!result.ok) return fail(400, { captcha: false });
    // The visitor passed
  }
};
```

Keep the API key on the server. [`$app/env/private`](https://svelte.dev/docs/kit/environment-variables) is for SvelteKit 3, where you declare both variables in `src/env.ts`. In SvelteKit 2, import them from `$env/static/private`. Google charges for more than [10,000 checks a month](https://docs.cloud.google.com/recaptcha/docs/faq). [Check the token on the server](#check-the-token-on-the-server) lists the options of the function and the reasons it gives.

The guides of Google use Enterprise for new keys, so set `enterprise`. An older key, which comes with a secret key, also works without the prop. Pass the secret key to the function then, in place of the other three:

```js
const result = await verifyReCaptchaToken({
  secretKey: RECAPTCHA_SECRET,
  token: data.get('g-recaptcha-response')
});
```

The checkbox loads when it comes near the viewport. Its place is kept free, so the page does not move.

### Without a checkbox

With `size="invisible"` most visitors see only a badge. Google shows a challenge when it is not sure about a visitor. This type needs a key of its own, because a key for the checkbox does not work here. To create one, choose "Challenge (v2)" and then "Invisible reCAPTCHA badge" in the [admin console](https://www.google.com/recaptcha/admin/create). Call `executeAsync()` when the form is sent:

```svelte
<form
  method="POST"
  use:enhance={async ({ formData, cancel }) => {
    try {
      formData.set('g-recaptcha-response', await recaptcha.executeAsync());
    } catch {
      cancel(); // Tell the visitor that the check failed
    }
  }}
>
  <input name="email" type="email" required />
  <button>Send</button>
  <ReCAPTCHA bind:this={recaptcha} sitekey="XYZ" enterprise size="invisible" />
</form>
```

- `executeAsync()` loads the script when that has not happened yet, and gives a new token each time. It rejects when the check fails and when the component is removed.
- When the visitor closes the challenge, Google does not tell the page, so the promise stays open. Do not disable the button while you wait: the next call takes the place of the first one, which then rejects.
- The script loads during hydration. [`trigger`](#load-the-scripts-later) delays it, but Google judges visitors better [when it has seen more of what they do](https://developers.google.com/recaptcha/docs/loading).
- You may hide the badge with `.grecaptcha-badge { visibility: hidden }` in global CSS when the page says "This site is protected by reCAPTCHA."

### With a score

A key that gives a score never interrupts the visitor. Your server gets a number from 0.0, which means a bot, to 1.0, and decides what to do. The components have the names and the props of [`react-google-recaptcha-v3`](https://github.com/t49tran/react-google-recaptcha-v3). Put the provider into the root layout, because Google judges visitors better when it sees every page:

```svelte
<!-- +layout.svelte -->
<script>
  import { GoogleReCaptchaProvider } from 'svelte-third-parties/google-recaptcha';

  let { children } = $props();
</script>

<GoogleReCaptchaProvider reCaptchaKey="XYZ" useEnterprise>
  {@render children()}
</GoogleReCaptchaProvider>
```

Ask for a token when the form is sent, and name the action:

```svelte
<!-- +page.svelte -->
<script>
  import { enhance } from '$app/forms';
  import { useGoogleReCaptcha } from 'svelte-third-parties/google-recaptcha';

  const { executeRecaptcha } = useGoogleReCaptcha();
</script>

<form
  method="POST"
  use:enhance={async ({ formData, cancel }) => {
    try {
      formData.set('g-recaptcha-response', await executeRecaptcha('signup'));
    } catch {
      cancel(); // Tell the visitor that the check failed
    }
  }}
>
  <input name="email" type="email" required />
  <button>Send</button>
</form>
```

The code for the server is the one for the checkbox, with two more options. Leave out neither of them, because Google calls a token valid for every action and with every score:

```js
const result = await verifyReCaptchaToken({
  projectId: GOOGLE_PROJECT_ID,
  apiKey: GOOGLE_API_KEY,
  siteKey: 'XYZ',
  token: data.get('g-recaptcha-response'),
  expectedAction: 'signup',
  minScore: 0.5
});
```

0.5 is where Google advises to start. To act on the score in another way, leave out `minScore` and read `result.data.riskAnalysis.score`, or `result.data.score` with an older key.

- `executeRecaptcha()` loads the script when that has not happened yet. It rejects when the script fails to load, when Google does not accept the key or gives no token, and when the provider is removed.
- When something blocks only a part of reCAPTCHA, Google can take 40 seconds to answer, and then with a token that is not valid.
- The rules for [hiding the badge](#without-a-checkbox) are the same.

### `ReCAPTCHA`

| Prop              | Type                                        | Description                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sitekey`         | `string`                                    | Required. Your site key, which is public. It has to be a key for the checkbox, or for the [invisible type](#without-a-checkbox) with `size="invisible"`. For a key that gives a score, use [`GoogleReCaptchaProvider`](#with-a-score). |
| `onChange`        | `(token: string \| null) => void`           | Runs with the token, and with `null` when it has expired or when a changed prop draws the widget again.                                                                                                                                |
| `onExpired`       | `() => void`                                | Runs in place of `onChange(null)`.                                                                                                                                                                                                     |
| `onErrored`       | `(error: Error) => void`                    | Runs when the script fails to load, for example because of a content blocker, and when Google cannot be reached or does not accept the key.                                                                                            |
| `size`            | `'normal' \| 'compact' \| 'invisible'`      | Default: `normal`.                                                                                                                                                                                                                     |
| `theme`           | `'light' \| 'dark'`                         | Default: `light`.                                                                                                                                                                                                                      |
| `badge`           | `'bottomright' \| 'bottomleft' \| 'inline'` | Place of the badge of the invisible type. Default: `bottomright`.                                                                                                                                                                      |
| `hl`              | `string`                                    | [Language code](https://docs.cloud.google.com/recaptcha/docs/language). By default Google uses the language of the browser.                                                                                                            |
| `action`          | `string`                                    | [Name of the action](https://docs.cloud.google.com/recaptcha/docs/actions-website), for the reports of Google.                                                                                                                         |
| `tabindex`        | `number`                                    | The `tabindex` of the widget and the challenge.                                                                                                                                                                                        |
| `isolated`        | `boolean`                                   | Keeps the widget apart from other reCAPTCHA widgets of the page.                                                                                                                                                                       |
| `enterprise`      | `boolean`                                   | Uses reCAPTCHA Enterprise. Use the same value everywhere in the app.                                                                                                                                                                   |
| `useRecaptchaNet` | `boolean`                                   | Loads the script from `recaptcha.net`, for visitors who cannot reach `google.com`.                                                                                                                                                     |
| `trigger`         | `'idle' \| 'interaction'`                   | Loads the script of the invisible type later, see [Load the scripts later](#load-the-scripts-later).                                                                                                                                   |
| `nonce`           | `string`                                    | Nonce for the script element.                                                                                                                                                                                                          |

Other attributes, such as `class`, are passed to the element around the widget.

With `bind:this` you can call `executeAsync()`, `execute()`, which only reports to `onChange`, `reset()`, `getValue()` and `getWidgetId()`. `getValue()` returns `null` until the widget exists.

### `GoogleReCaptchaProvider`

| Prop              | Type                        | Description                                                                                                                                        |
| ----------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reCaptchaKey`    | `string`                    | Required. Your site key, which is public. It has to be a key that gives a score.                                                                   |
| `useEnterprise`   | `boolean`                   | Uses reCAPTCHA Enterprise. Use the same value everywhere in the app, also for `enterprise` of `ReCAPTCHA`.                                         |
| `useRecaptchaNet` | `boolean`                   | Loads the script from `recaptcha.net`, for visitors who cannot reach `google.com`.                                                                 |
| `language`        | `string`                    | [Language code](https://docs.cloud.google.com/recaptcha/docs/language). By default Google uses the language of the browser.                        |
| `container`       | `{ element?, parameters? }` | `element` is the element, or its `id`, that gets the badge in place of the corner of the window. `parameters` has `badge`, `theme` and `tabindex`. |
| `scriptProps`     | `{ nonce?: string }`        | Nonce for the script element.                                                                                                                      |
| `trigger`         | `'idle' \| 'interaction'`   | Loads the script later, see [Load the scripts later](#load-the-scripts-later). `executeRecaptcha()` does not wait for it.                          |

`useGoogleReCaptcha()` returns `executeRecaptcha(action)`. Call it during the initialization of a component inside of the provider.

`GoogleReCaptcha` asks for a token when it appears:

| Prop               | Type                                  | Description                                                                                                        |
| ------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `onVerify`         | `(token: string) => void`             | Required. Runs with the token.                                                                                     |
| `onError`          | `(error: Error) => void`              | Runs when there is no token.                                                                                       |
| `action`           | `string`                              | [Name of the action](https://docs.cloud.google.com/recaptcha/docs/actions-website). A change asks for a new token. |
| `refreshReCaptcha` | `boolean \| string \| number \| null` | Any value. A change asks for a new token.                                                                          |

### Migrating from `react-google-recaptcha`

| React                                                               | Svelte                                                              |
| ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `import ReCAPTCHA from 'react-google-recaptcha'`                    | `import { ReCAPTCHA } from 'svelte-third-parties/google-recaptcha'` |
| `ref={recaptchaRef}` and `recaptchaRef.current.executeAsync()`      | `bind:this={recaptcha}` and `recaptcha.executeAsync()`              |
| `window.recaptchaOptions = { enterprise, useRecaptchaNet, nonce }`  | The props `enterprise`, `useRecaptchaNet` and `nonce`               |
| `className`                                                         | `class`                                                             |
| `reset()` before the next `executeAsync()`                          | Not needed                                                          |
| `type`, `stoken`, `grecaptcha`, `asyncScriptOnLoad`, `forceReset()` | Not available                                                       |

### Migrating from `react-google-recaptcha-v3`

| React                                                                        | Svelte                                                             |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `import { … } from 'react-google-recaptcha-v3'`                              | `import { … } from 'svelte-third-parties/google-recaptcha'`        |
| `if (!executeRecaptcha) return`                                              | Not needed. The function is always there, and waits for the script |
| `useCallback` around `onVerify`                                              | Not needed. A new function asks for no new token                   |
| `withGoogleReCaptcha`, `GoogleReCaptchaConsumer`, `GoogleReCaptchaContext`   | `useGoogleReCaptcha()`                                             |
| The callbacks in `container.parameters`                                      | The promise of `executeRecaptcha()`                                |
| `async`, `defer`, `appendTo`, `id` and `onLoadCallbackName` in `scriptProps` | Not available. The script never blocks the page                    |

## hCaptcha

`HCaptcha` protects a form with the checkbox of [hCaptcha](https://www.hcaptcha.com), or without one. It has the name and the props of [`@hcaptcha/react-hcaptcha`](https://github.com/hCaptcha/react-hcaptcha).

```svelte
<script>
  import { enhance } from '$app/forms';
  import { HCaptcha } from 'svelte-third-parties/hcaptcha';

  let hcaptcha;
  let token = $state('');
</script>

<form
  method="POST"
  use:enhance={() =>
    async ({ update }) => {
      await update();
      hcaptcha?.resetCaptcha();
      token = '';
    }}
>
  <input name="email" type="email" required />
  <HCaptcha
    bind:this={hcaptcha}
    sitekey="XYZ"
    onVerify={(value) => (token = value)}
    onExpire={() => (token = '')}
    onError={() => (token = '')}
  />
  <button disabled={!token}>Send</button>
</form>
```

The widget adds the token to the form as `h-captcha-response`. A token means nothing until your server has checked it, which works once and within two minutes. That is why the example calls `resetCaptcha()` after each answer.

```js
// +page.server.js
import { fail } from '@sveltejs/kit';
import { verifyHCaptchaToken } from 'svelte-third-parties/hcaptcha/server';
import { HCAPTCHA_SECRET } from '$app/env/private';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const result = await verifyHCaptchaToken({
      secretKey: HCAPTCHA_SECRET,
      sitekey: 'XYZ',
      token: data.get('h-captcha-response')
    });
    if (!result.ok) return fail(400, { captcha: false });
    // The visitor passed
  }
};
```

Keep the secret key on the server. [`$app/env/private`](https://svelte.dev/docs/kit/environment-variables) is for SvelteKit 3, where you declare the variable in `src/env.ts`. In SvelteKit 2, import it from `$env/static/private`. [Check the token on the server](#check-the-token-on-the-server) lists the options of the function and the reasons it gives.

hCaptcha [does not accept your own key on `localhost`](https://docs.hcaptcha.com/#local-development). During development use its test key `10000000-ffff-ffff-ffff-000000000001` with the secret key `0x0000000000000000000000000000000000000000`. It gives a token without a challenge and protects nothing.

The checkbox loads when it comes near the viewport. Its place is kept free, so the page does not move.

### hCaptcha without a checkbox

With `size="invisible"` the visitor sees only a challenge, and only when hCaptcha asks for one. Call `execute({ async: true })` when the form is sent:

```svelte
<form
  method="POST"
  use:enhance={async ({ formData, cancel }) => {
    try {
      const { response } = await hcaptcha.execute({ async: true });
      formData.set('h-captcha-response', response);
    } catch {
      cancel(); // Tell the visitor that the check failed
    }
  }}
>
  <input name="email" type="email" required />
  <button>Send</button>
  <HCaptcha bind:this={hcaptcha} sitekey="XYZ" size="invisible" />
</form>
```

- `execute()` loads the script when that has not happened yet, and gives a new token each time. The promise rejects when the check fails, when the visitor closes the challenge (`challenge-closed`), when a later call takes its place and when the component is removed.
- The script loads during hydration. [`trigger`](#load-the-scripts-later) delays it.
- hCaptcha asks you to [name it on the page](https://docs.hcaptcha.com/invisible), with links to its privacy policy and its terms.
- When something blocks only a part of hCaptcha, it does not tell the page, and the promise stays open.

To ask for a token from another component, put `HCaptchaProvider` around both:

```svelte
<!-- +layout.svelte -->
<script>
  import { HCaptchaProvider } from 'svelte-third-parties/hcaptcha';

  let { children } = $props();
</script>

<HCaptchaProvider sitekey="XYZ" size="invisible">
  {@render children()}
</HCaptchaProvider>
```

```svelte
<!-- Send.svelte -->
<script>
  import { useHCaptcha } from 'svelte-third-parties/hcaptcha';

  const captcha = useHCaptcha();

  async function send() {
    const token = await captcha.executeInstance();
    if (token) {
      // Send it to your server
    }
  }
</script>

<button onclick={send}>Send</button>
{#if captcha.error}<p>Please try again.</p>{/if}
```

### `HCaptcha`

| Prop                                 | Type                                    | Description                                                                                                                                                                                                                                                                                                        |
| ------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sitekey`                            | `string`                                | Required. Your site key, which is public.                                                                                                                                                                                                                                                                          |
| `onVerify`                           | `(token: string, ekey: string) => void` | Runs with the token and the ID of the challenge.                                                                                                                                                                                                                                                                   |
| `onExpire`                           | `() => void`                            | Runs when the token has expired, and when a changed prop draws the widget again and the token is gone.                                                                                                                                                                                                             |
| `onError`                            | `(error: string) => void`               | Runs with a [code of hCaptcha](https://docs.hcaptcha.com/configuration#error-codes), with `script-error` when the script fails to load, for example because of a content blocker, and with `invalid-configuration` when hCaptcha does not accept a prop, such as a `sitekey` that is no key.                       |
| `size`                               | `'normal' \| 'compact' \| 'invisible'`  | Default: `normal`.                                                                                                                                                                                                                                                                                                 |
| `theme`                              | `'light' \| 'dark' \| 'contrast'`       | Default: `light`.                                                                                                                                                                                                                                                                                                  |
| `languageOverride`                   | `string`                                | [Language code](https://docs.hcaptcha.com/languages). By default hCaptcha uses the language of the browser.                                                                                                                                                                                                        |
| `tabindex`                           | `number`                                | The `tabindex` of the widget and the challenge.                                                                                                                                                                                                                                                                    |
| `challenge-container`                | `string \| HTMLElement`                 | Element, or its `id`, that shows the challenge in place of the popup.                                                                                                                                                                                                                                              |
| `onLoad`                             | `() => void`                            | Runs once, when hCaptcha has loaded and the widget is there.                                                                                                                                                                                                                                                       |
| `onReady`                            | `() => void`                            | Runs each time the widget has been drawn.                                                                                                                                                                                                                                                                          |
| `onOpen`, `onClose`, `onChalExpired` | `() => void`                            | Run when the challenge opens, when the visitor closes it, and when the visitor did not answer in time.                                                                                                                                                                                                             |
| `reCaptchaCompat`                    | `boolean`                               | Lets hCaptcha replace `window.grecaptcha` and add the token as `g-recaptcha-response` too. New reCAPTCHA widgets then do not appear on the page. Use the same value everywhere in the app. A script of hCaptcha that the page loads itself decides for all of them, so give it the same setting. Default: `false`. |
| `trigger`                            | `'idle' \| 'interaction'`               | Loads the script of the invisible type later, see [Load the scripts later](#load-the-scripts-later). `execute()` does not wait for it.                                                                                                                                                                             |
| `nonce`                              | `string`                                | Nonce for the script element.                                                                                                                                                                                                                                                                                      |

Other attributes, such as `class`, are passed to the element around the widget.

With `bind:this` you can call `execute()`, `resetCaptcha()`, `getResponse()`, `getRespKey()`, `isReady()`, `close()` and `setData()`. Without `async: true`, `execute()` only reports to `onVerify`. `setData()` and the `rqdata` option of `execute()` are for hCaptcha Enterprise.

### `HCaptchaProvider`

It takes `sitekey`, `size`, `theme`, `languageOverride`, `reCaptchaCompat`, `trigger` and `nonce` from [`HCaptcha`](#hcaptcha-1), and these props:

| Prop       | Type                      | Description                                                                              |
| ---------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| `onVerify` | `(token: string) => void` | Runs with each token.                                                                    |
| `onError`  | `(error: string) => void` | Runs with the reason when there is no token, also when the visitor closes the challenge. |
| `rqdata`   | `string`                  | Data for hCaptcha Enterprise.                                                            |

Call `useHCaptcha()` during the initialization of a component inside of the provider. It returns an object:

| Property                       | Description                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `executeInstance({ rqdata }?)` | Resolves with a new token, and with `undefined` when there is none. It loads the script when that has not happened yet. |
| `resetInstance()`              | Clears the token.                                                                                                       |
| `token`                        | The token, or `null`.                                                                                                   |
| `error`                        | The reason of the latest failure, or `null`.                                                                            |
| `ready`                        | Whether the widget is there.                                                                                            |
| `sitekey`                      | The site key.                                                                                                           |

Read `token`, `error` and `ready` from the object. When you destructure them, they no longer change.

### Migrating from `@hcaptcha/react-hcaptcha`

| React                                                                                                                         | Svelte                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `import HCaptcha from '@hcaptcha/react-hcaptcha'`                                                                             | `import { HCaptcha } from 'svelte-third-parties/hcaptcha'`                                                                                                                                            |
| `ref={captchaRef}` and `captchaRef.current.execute()`                                                                         | `bind:this={hcaptcha}` and `hcaptcha.execute()`                                                                                                                                                       |
| No `reCaptchaCompat`, and a server that reads `g-recaptcha-response`, or code that uses hCaptcha as `window.grecaptcha`       | `reCaptchaCompat={true}` for every `HCaptcha`, because the default is `false` here. It fills in the field of the form. A handler that sets the token itself has to use the name that the server reads |
| `disabled={!ready}` and `const { ready, token } = useHCaptcha()`                                                              | `captcha.token` of `const captcha = useHCaptcha()`. There is no need to wait for `ready`                                                                                                              |
| `removeCaptcha()` and `renderCaptcha()`                                                                                       | `{#if}` around the component                                                                                                                                                                          |
| `loadAsync`, `scriptLocation`, `cleanup`, `sentry`, `userJourneys`                                                            | Not needed                                                                                                                                                                                            |
| `custom` with a theme object, `endpoint`, `apihost`, `assethost`, `imghost`, `reportapi`, `host`, `scriptSource`, `secureApi` | Not available                                                                                                                                                                                         |

## Cloudflare Turnstile

`Turnstile` protects a form with [Cloudflare Turnstile](https://www.cloudflare.com/application-services/products/turnstile/), which hardly ever asks the visitor for anything. It has the name and the props of [`@marsidev/react-turnstile`](https://github.com/marsidev/react-turnstile).

```svelte
<script>
  import { enhance } from '$app/forms';
  import { Turnstile } from 'svelte-third-parties/turnstile';

  let turnstile;
  let token = $state('');
</script>

<form
  method="POST"
  use:enhance={() =>
    async ({ update }) => {
      await update();
      turnstile?.reset();
      token = '';
    }}
>
  <input name="email" type="email" required />
  <Turnstile
    bind:this={turnstile}
    siteKey="XYZ"
    onSuccess={(value) => (token = value)}
    onExpire={() => (token = '')}
    onError={() => (token = '')}
  />
  <button disabled={!token}>Send</button>
</form>
```

The widget adds the token to the form as `cf-turnstile-response`. A token means nothing until your server has checked it, which works once and within five minutes. That is why the example calls `reset()` after each answer.

```js
// +page.server.js
import { fail } from '@sveltejs/kit';
import { verifyTurnstileToken } from 'svelte-third-parties/turnstile/server';
import { TURNSTILE_SECRET } from '$app/env/private';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const result = await verifyTurnstileToken({
      secretKey: TURNSTILE_SECRET,
      token: data.get('cf-turnstile-response')
    });
    if (!result.ok) return fail(400, { captcha: false });
    // The visitor passed
  }
};
```

Keep the secret key on the server. [`$app/env/private`](https://svelte.dev/docs/kit/environment-variables) is for SvelteKit 3, where you declare the variable in `src/env.ts`. In SvelteKit 2, import it from `$env/static/private`. [Check the token on the server](#check-the-token-on-the-server) lists the options of the function and the reasons it gives.

During development use the [test keys of Cloudflare](https://developers.cloudflare.com/turnstile/troubleshooting/testing/), which work on `localhost` too: the site key `1x00000000000000000000AA` with the secret key `1x0000000000000000000000000000000AA` always passes and protects nothing. The answer for the test keys has no action and the host `example.com`, so leave out `expectedAction` and `allowedHostnames` there.

The widget loads when it comes near the viewport. Its place is kept free, so the page does not move.

### Turnstile without a visible widget

With `execution: 'execute'` the check starts when you ask for it, for example when the form is sent. `appearance: 'interaction-only'` shows the widget only when the visitor has to do something. For a site key of the invisible type set `size: 'invisible'` in its place.

```svelte
<form
  method="POST"
  use:enhance={async ({ formData, cancel }) => {
    try {
      turnstile.execute();
      formData.set('cf-turnstile-response', await turnstile.getResponsePromise());
    } catch {
      cancel(); // Tell the visitor that the check failed
    }
  }}
>
  <input name="email" type="email" required />
  <button>Send</button>
  <Turnstile bind:this={turnstile} siteKey="XYZ" options={{ execution: 'execute', appearance: 'interaction-only' }} />
</form>
```

- `execute()` loads the script when that has not happened yet, and each call gets a new token. A call that comes before the answer takes the place of the former one, whose promise rejects with `turnstile-replaced`. After `reset()` it rejects with `turnstile-reset`.
- `getResponsePromise()` rejects after 30 seconds without a token, when the script fails to load and when the component is removed. Cloudflare repeats a check that failed until then. With `retry: 'never'` the promise rejects at once.
- The script loads during hydration. [`trigger`](#load-the-scripts-later) delays it.

Without `execution: 'execute'` the check runs when the page loads. Use the token as with a visible widget then.

### `Turnstile`

| Prop                                        | Type                                                     | Description                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `siteKey`                                   | `string`                                                 | Required. Your site key, which is public.                                                                                                                                                                                                                                                                                                    |
| `options`                                   | `TurnstileOptions`                                       | See below.                                                                                                                                                                                                                                                                                                                                   |
| `onSuccess`                                 | `(token: string, preClearanceObtained: boolean) => void` | Runs with the token.                                                                                                                                                                                                                                                                                                                         |
| `onExpire`                                  | `() => void`                                             | Runs when the token has expired, and when a changed option draws the widget again and the token is gone.                                                                                                                                                                                                                                     |
| `onError`                                   | `(error: string) => void`                                | Runs with a [code of Cloudflare](https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/), with `script-error` when the script fails to load, for example because of a content blocker, and with a message when Cloudflare does not accept an option. Return `true` to keep the code out of the console. |
| `onTimeout`                                 | `() => void`                                             | Runs when the visitor did not answer in time.                                                                                                                                                                                                                                                                                                |
| `onBeforeInteractive`, `onAfterInteractive` | `() => void`                                             | Run before and after the visitor has to do something.                                                                                                                                                                                                                                                                                        |
| `onUnsupported`                             | `() => void`                                             | Runs when Turnstile does not support the browser.                                                                                                                                                                                                                                                                                            |
| `onWidgetLoad`                              | `(id: string) => void`                                   | Runs each time the widget has been drawn.                                                                                                                                                                                                                                                                                                    |
| `trigger`                                   | `'idle' \| 'interaction'`                                | Loads the script of a widget that is not visible later, see [Load the scripts later](#load-the-scripts-later). `execute()` does not wait for it.                                                                                                                                                                                             |
| `nonce`                                     | `string`                                                 | Nonce for the script element.                                                                                                                                                                                                                                                                                                                |

Other attributes, such as `class`, are passed to the element around the widget.

`options` takes the [settings of Cloudflare](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/) in camel case:

| Option                                                                   | Description                                                                                                                                         |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                                                                   | `normal`, `flexible` (the whole width), `compact` or `invisible`. Default: `normal`.                                                                |
| `theme`                                                                  | `auto`, `light` or `dark`. Default: `auto`.                                                                                                         |
| `language`                                                               | [Language code](https://developers.cloudflare.com/turnstile/reference/supported-languages/). By default Turnstile uses the language of the browser. |
| `appearance`                                                             | `always`, `interaction-only` or `execute`. Default: `always`.                                                                                       |
| `execution`                                                              | `render` or `execute`. With `execute` alone the widget is visible while it waits. Default: `render`.                                                |
| `action`, `cData`                                                        | Text that your server gets back with the result of the check.                                                                                       |
| `responseField`, `responseFieldName`                                     | Whether the token is added to the form, and under which name.                                                                                       |
| `refreshExpired`, `refreshTimeout`                                       | What happens with an expired token or an unanswered challenge: `auto`, `manual` or `never`.                                                         |
| `retry`, `retryInterval`                                                 | `auto` or `never`, and the milliseconds between two tries.                                                                                          |
| `tabIndex`, `feedbackEnabled`, `offlabelShowPrivacy`, `offlabelShowHelp` | As Cloudflare describes them.                                                                                                                       |

With `bind:this` you can call `execute()`, `reset()`, `getResponse()`, `getResponsePromise(timeout)` and `isExpired()`.

### Migrating from `@marsidev/react-turnstile`

| React                                                                                              | Svelte                                                                                                                                    |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `import { Turnstile } from '@marsidev/react-turnstile'`                                            | `import { Turnstile } from 'svelte-third-parties/turnstile'`                                                                              |
| `ref={ref}` and `ref.current?.reset()`                                                             | `bind:this={turnstile}` and `turnstile?.reset()`                                                                                          |
| `import { verifyTurnstileToken } from '@marsidev/react-turnstile/server'`                          | `import { verifyTurnstileToken } from 'svelte-third-parties/turnstile/server'`, which also gives the codes of Cloudflare for `http-error` |
| `scriptOptions={{ nonce }}`                                                                        | `nonce`                                                                                                                                   |
| `scriptOptions={{ onError }}`                                                                      | `onError`, which gets `script-error`                                                                                                      |
| `getResponsePromise(timeout, retry)`                                                               | `getResponsePromise(timeout)`, which does not need an interval                                                                            |
| `remove()` and `render()`                                                                          | `{#if}` around the component                                                                                                              |
| `injectScript`, `onLoadScript`, `rerenderOnCallbackChange` and the other `scriptOptions`           | Not needed                                                                                                                                |
| `as`, `scriptOptions.region`                                                                       | Not available. Remove them, because unknown props become attributes of the element                                                        |
| `region` of `verifyTurnstileToken`, and the constants and the type of the error codes of `/server` | Not available. With `region` nobody passes                                                                                                |

## Check the token on the server

`ReCAPTCHA`, `HCaptcha` and `Turnstile` only give the visitor a token. Each has a function that asks the service whether it is real:

| Function               | Import from                                    | Keys                                                                 |
| ---------------------- | ---------------------------------------------- | -------------------------------------------------------------------- |
| `verifyReCaptchaToken` | `svelte-third-parties/google-recaptcha/server` | `projectId`, `apiKey` and `siteKey`, or `secretKey` for an older key |
| `verifyHCaptchaToken`  | `svelte-third-parties/hcaptcha/server`         | `secretKey`                                                          |
| `verifyTurnstileToken` | `svelte-third-parties/turnstile/server`        | `secretKey`                                                          |

Call it in the form action or the endpoint that does the work, not in one of its own, which a bot would leave out. It does not need SvelteKit, only a server with `fetch`.

The function does not throw. When the service says yes, the result is `{ ok: true, data }` with its answer. In every other case, also when the service cannot be reached, it is `{ ok: false, reason, errorCodes }`:

| `reason`                                                                               | Meaning                                                                                                                                                                                |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invalid-token`                                                                        | The form has no token.                                                                                                                                                                 |
| `siteverify-rejected`                                                                  | The service refuses the token, for example because it is used or too old. `errorCodes` has its reasons. With hCaptcha and an older key of Google, a wrong secret key ends up here too. |
| `action-mismatch`, `hostname-mismatch`, `cdata-mismatch`, `token-expired`, `low-score` | The token is real, but not what you expect.                                                                                                                                            |
| `invalid-secret`                                                                       | A key is missing, for example because its variable is not set.                                                                                                                         |
| `invalid-options`                                                                      | An option has a wrong value or does not exist. `errorCodes` has its name.                                                                                                              |
| `http-error`                                                                           | The service answers with an error, whose status is in `httpStatus`. Turnstile and a new key of Google report a wrong key this way, with the text in `errorCodes`.                      |
| `timeout`, `network-error`, `invalid-response`, `aborted`                              | There is no usable answer.                                                                                                                                                             |

With a wrong key nobody passes. Write the reason into your log, so that you notice:

```js
if (!result.ok) {
  console.error(result.reason, result.errorCodes);
  return fail(400, { captcha: false });
}
```

| Option             | For                  | Description                                                                                                                                                      |
| ------------------ | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `token`            | all                  | Required. The field of the form, as `data.get()` gives it.                                                                                                       |
| `remoteIp`         | all                  | The address of the visitor, which hCaptcha recommends. In SvelteKit it is `getClientAddress()`. Do not take it from a header that visitors can write themselves. |
| `timeoutMs`        | all                  | How long to wait for the service. Default: `10000`.                                                                                                              |
| `signal`, `fetch`  | all                  | An `AbortSignal`, and a function in place of the global `fetch`.                                                                                                 |
| `expectedAction`   | reCAPTCHA, Turnstile | The `action` of the widget, or the one in `executeRecaptcha('signup')`. A token for another form does not pass then.                                             |
| `allowedHostnames` | reCAPTCHA, Turnstile | The hosts of your site, such as `['example.com', 'www.example.com']`. Needed only when the key itself is not limited to them.                                    |
| `minScore`         | reCAPTCHA            | The lowest score that passes, from 0 to 1. Without it the score does not count.                                                                                  |
| `sitekey`          | hCaptcha             | The key of the widget. Without it a token from an easier widget of your account passes too.                                                                      |
| `expectedCdata`    | Turnstile            | The `cData` of the widget.                                                                                                                                       |
| `maxAgeSeconds`    | Turnstile            | Refuses a token that is older. Cloudflare accepts one for five minutes.                                                                                          |
| `idempotencyKey`   | Turnstile            | A UUID. With the same one, Cloudflare answers a second request for the same token like the first. `maxAgeSeconds` counts each time.                              |

## Google sign-in

`GoogleLogin` shows the button of [Sign in with Google](https://developers.google.com/identity/gsi/web/guides/overview), and [One Tap](#one-tap) offers the sign-in without a click on it. [`useGoogleLogin`](#usegooglelogin) asks for access to the data of the visitor. The names and the props are those of [`@react-oauth/google`](https://github.com/MomenSherif/react-oauth).

You need a [client ID](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), which is public. Add the origins of your site to it, and for development both `http://localhost` and `http://localhost:5173`.

```svelte
<!-- src/routes/login/+page.svelte -->
<script>
  import { enhance } from '$app/forms';
  import { GoogleLogin, GoogleOAuthProvider } from 'svelte-third-parties/google-oauth';

  let form;

  function signIn({ credential }) {
    form.elements.credential.value = credential;
    form.requestSubmit();
  }
</script>

<GoogleOAuthProvider clientId="XYZ.apps.googleusercontent.com">
  <GoogleLogin onSuccess={signIn} />
</GoogleOAuthProvider>

<form method="POST" use:enhance bind:this={form}>
  <input type="hidden" name="credential" />
</form>
```

The `credential` is an ID token. Anyone can send your server a made-up one, so check it there before you sign the visitor in, for example with [`google-auth-library`](https://www.npmjs.com/package/google-auth-library):

```js
// src/routes/login/+page.server.js
import { fail, redirect } from '@sveltejs/kit';
import { OAuth2Client } from 'google-auth-library';

const google = new OAuth2Client();

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const ticket = await google
      .verifyIdToken({ idToken: String(data.get('credential')), audience: 'XYZ.apps.googleusercontent.com' })
      .catch(() => undefined);
    const visitor = ticket?.getPayload();
    if (!visitor) return fail(400, { google: false });
    // Find or create the account that belongs to `visitor.sub`, and start your own session
    redirect(303, '/');
  }
};
```

Use `sub` to recognize an account, because an email address can change. The token also has `email`, `email_verified`, `name` and `picture`.

The script loads when the button comes near the viewport. The place of the button is kept free, so the page does not move.

### One Tap

Set `useOneTap` on `GoogleLogin` to show One Tap as well. To show it without a button, for example on every page, call `useGoogleOneTapLogin` in a component inside of the provider:

```svelte
<script>
  import { useGoogleOneTapLogin } from 'svelte-third-parties/google-oauth';

  let { user, signIn } = $props();

  useGoogleOneTapLogin(() => ({ onSuccess: signIn, disabled: !!user }));
</script>
```

It takes the options as an object too, but only a function follows changes, such as `disabled` after the sign-in. The options are `onSuccess`, `onError`, `promptMomentNotification`, `disabled` and the [settings of Google](#googlelogin). One Tap appears after the page has loaded, and only when the visitor is signed in to Google. After the visitor has closed it, it stays away for some time, so always offer a button too.

With `auto_select` visitors who have signed in before are signed in without a click. Chrome does so at most once in ten minutes. Call `googleLogout()` when they sign out, or they are soon signed in again. After that they click once in One Tap to sign in. The function returns a promise: wait for it before you leave the page.

### `GoogleLogin`

| Prop                       | Type                                                             | Description                                                                                                                                                                                                       |
| -------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onSuccess`                | `(response) => void`                                             | Required. Gets `credential`, `clientId`, `select_by`, which names the [way of the sign-in](https://developers.google.com/identity/gsi/web/reference/js-reference#select_by), and `state` when the button has one. |
| `onError`                  | `() => void`                                                     | Runs when Google answers without a credential. Google does not tell when the visitor closes the window.                                                                                                           |
| `useOneTap`                | `boolean`                                                        | Shows One Tap as well.                                                                                                                                                                                            |
| `promptMomentNotification` | `(notification) => void`                                         | Tells [what has become of One Tap](https://developers.google.com/identity/gsi/web/reference/js-reference#PromptMomentNotification). Chrome can send it up to a minute late.                                       |
| `type`                     | `'standard' \| 'icon'`                                           | `icon` shows only the logo. Default: `standard`.                                                                                                                                                                  |
| `theme`                    | `'outline' \| 'filled_blue' \| 'filled_black' \| 'outline_dark'` | Default: `outline`.                                                                                                                                                                                               |
| `size`                     | `'large' \| 'medium' \| 'small'`                                 | Height of 40, 32 or 20 pixels. Default: `large`.                                                                                                                                                                  |
| `text`                     | `'signin_with' \| 'signup_with' \| 'continue_with' \| 'signin'`  | Text of the button.                                                                                                                                                                                               |
| `shape`                    | `'rectangular' \| 'pill' \| 'circle' \| 'square'`                | `circle` and `square` are for `icon`.                                                                                                                                                                             |
| `logo_alignment`           | `'left' \| 'center'`                                             | Place of the logo.                                                                                                                                                                                                |
| `width`                    | `string \| number`                                               | Pixels, 400 at most. By default the button fills its container.                                                                                                                                                   |
| `locale`                   | `string`                                                         | Language code. Default: that of the provider.                                                                                                                                                                     |
| `state`                    | `string`                                                         | Comes back in `onSuccess`.                                                                                                                                                                                        |
| `click_listener`           | `() => void`                                                     | Runs on each click.                                                                                                                                                                                               |
| `containerProps`           | `object`                                                         | Attributes of the element around the button, such as `class`.                                                                                                                                                     |

The other props are the [settings of Google](https://developers.google.com/identity/gsi/web/reference/js-reference#IdConfiguration) under their own names, for example:

| Setting                                      | Description                                                                                                                       |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `auto_select`                                | Signs visitors in without a click, see [One Tap](#one-tap).                                                                       |
| `cancel_on_tap_outside`                      | `false` keeps One Tap open when the visitor clicks next to it.                                                                    |
| `context`                                    | Title of One Tap: `signin`, `signup` or `use`.                                                                                    |
| `hd`                                         | Domain of a Google Workspace. It only filters the accounts that Google offers, so also check the `hd` of the token on the server. |
| `login_hint`                                 | Email address of the visitor, to skip the choice of an account.                                                                   |
| `nonce`                                      | A random string from your server that comes back in the token. It is not the nonce of a Content Security Policy.                  |
| `use_fedcm_for_button`, `button_auto_select` | Let Chrome show the choice of the account in place of a window.                                                                   |
| `ux_mode`, `login_uri`                       | `redirect` replaces the window with a page of Google, which sends the credential to `login_uri` on your server. See below.        |

With `ux_mode="redirect"` the credential arrives as a `POST` with the same field `credential`, so the action above can take it, and `onSuccess` does not run. It needs three more things:

- Add the full address of `login_uri` to the authorized redirect URIs of your client ID. It can take some minutes until Google accepts it.
- Allow the request in SvelteKit with `csrf: { trustedOrigins: ['https://accounts.google.com'] }`. The development server does not check it. `vite preview` on `http://localhost` blocks it all the same, because browsers hide the origin of Google from a page without HTTPS.
- Compare the field `g_csrf_token` with the cookie of the same name, and refuse the request when they differ or one is missing. [Google asks for this check](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

All buttons and One Tap share one setup of Google. When their settings differ, for example in `login_uri`, each gets its own, and Google then writes a warning to the console that you can ignore.

The sign-in and `useGoogleLogin` open a window. A `Cross-Origin-Opener-Policy` of `same-origin` breaks it, so use `same-origin-allow-popups`.

### `useGoogleLogin`

`useGoogleLogin` asks visitors for access to their data at Google, for example their calendar. It works with a button of your own, in a component inside of the provider:

```svelte
<script>
  import { useGoogleLogin } from 'svelte-third-parties/google-oauth';

  let events = $state.raw([]);

  const login = useGoogleLogin({
    scope: 'https://www.googleapis.com/auth/calendar.readonly',
    onSuccess: async ({ access_token }) => {
      const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        headers: { Authorization: `Bearer ${access_token}` }
      });
      events = (await response.json()).items;
    }
  });
</script>

<button onclick={() => login()}>Show my calendar</button>
```

Call `login` directly in the click handler, because browsers block the window otherwise. The script loads after the page, and a click that comes earlier waits for it. When that takes too long, the browser blocks the window, and `onNonOAuthError` gets `popup_failed_to_open`.

The access token expires after about an hour. `login({ prompt: '' })` gets a new one without asking for the permission again. Visitors with several Google accounts still choose one each time, unless you add their email address: `login({ prompt: '', login_hint: email })`.

Visitors can refuse single scopes. `hasGrantedAllScopesGoogle(response, scope, …)` tells whether they have allowed all of the scopes that you name, and `hasGrantedAnyScopeGoogle` whether they have allowed at least one. `response` is what `onSuccess` gets.

Do not sign visitors in with an access token that a browser sends to your server. It does not tell for which site Google has made it, so [another site could send you that of its own visitor](https://www.rfc-editor.org/rfc/rfc6749#section-10.16). Use `GoogleLogin`, or the ID token that your server gets for a code.

#### Access from your server

With `flow: 'auth-code'`, `onSuccess` gets a `code` in place of the token. Send it to your server, for example with a form like that of the [sign-in](#google-sign-in). The server exchanges it for tokens with your client secret, which must never get into the browser:

```js
// src/routes/calendar/+page.server.js
import { fail } from '@sveltejs/kit';
import { OAuth2Client } from 'google-auth-library';
import { GOOGLE_CLIENT_SECRET } from '$env/static/private';

const google = new OAuth2Client({
  clientId: 'XYZ.apps.googleusercontent.com',
  clientSecret: GOOGLE_CLIENT_SECRET,
  // Not an address, because the code comes from the window
  redirectUri: 'postmessage'
});

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const answer = await google.getToken(String(data.get('code'))).catch(() => undefined);
    if (!answer) return fail(400, { google: false });
    // `answer.tokens` has `access_token`, `refresh_token` and `id_token`. Keep them on the server
  }
};
```

The `refresh_token` gives access also when the visitor is away. The `id_token` is like the `credential` of `GoogleLogin`.

With `ux_mode: 'redirect'` a page of Google takes the place of the window. It sends the visitor to `redirect_uri` on your server with `code` and `state` in the address, and `onSuccess` does not run. Add that address to the authorized redirect URIs of your client ID, and use it in place of `postmessage`.

Set `state` to a random value that your server also keeps in a cookie with `HttpOnly`, `Secure` and `SameSite=Lax`, which are the defaults of SvelteKit, apart from `Secure` during development. With a name that starts with `__Host-`, no other subdomain can set it. Such a name needs HTTPS and `path: '/'`, so use another one during development. When the visitor comes back, delete the cookie, and refuse the request when one of the two values is missing or they differ. Otherwise another site could connect its own account to that of your visitor.

#### Options

Pass a function that returns the options when they change. The function that you get follows them. An answer goes to the handlers from the time of the click.

| Option                    | Type                        | Description                                                                                                                                                                                                                                                               |
| ------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `flow`                    | `'implicit' \| 'auth-code'` | `implicit` gives the browser an access token, `auth-code` gives a code for your server. Default: `implicit`.                                                                                                                                                              |
| `scope`                   | `string`                    | The [scopes](https://developers.google.com/identity/protocols/oauth2/scopes), separated by spaces, in addition to `openid profile email`.                                                                                                                                 |
| `overrideScope`           | `boolean`                   | Asks only for `scope`.                                                                                                                                                                                                                                                    |
| `onSuccess`               | `(response) => void`        | Gets [`access_token`, `expires_in` and `scope`](https://developers.google.com/identity/oauth2/web/reference/js-reference#TokenResponse), or with `auth-code` [`code` and `scope`](https://developers.google.com/identity/oauth2/web/reference/js-reference#CodeResponse). |
| `onError`                 | `({ error }) => void`       | Runs when Google answers with an error, for example `access_denied`.                                                                                                                                                                                                      |
| `onNonOAuthError`         | `({ type }) => void`        | Runs when there is no answer. `type` is `popup_closed`, which can also mean that the visitor has refused, `popup_failed_to_open` when the browser has blocked the window, or `unknown`, for example when the script is blocked.                                           |
| `login_hint`              | `string`                    | Email address of the visitor, to skip the choice of an account.                                                                                                                                                                                                           |
| `hd`                      | `string`                    | Domain of a Google Workspace.                                                                                                                                                                                                                                             |
| `state`                   | `string`                    | Comes back with the answer.                                                                                                                                                                                                                                               |
| `include_granted_scopes`  | `boolean`                   | `false` leaves out what the visitor has allowed before.                                                                                                                                                                                                                   |
| `prompt`                  | `string`                    | Only for `implicit`: `''`, `'none'`, `'consent'` or `'select_account'`, which is the default.                                                                                                                                                                             |
| `select_account`          | `boolean`                   | Only for `auth-code`: lets the visitor choose the account.                                                                                                                                                                                                                |
| `ux_mode`, `redirect_uri` | `string`                    | Only for `auth-code`, see above.                                                                                                                                                                                                                                          |

With `implicit`, `login` takes an object that changes `scope`, `prompt`, `login_hint`, `state` or `include_granted_scopes` for one request.

### `GoogleOAuthProvider`

| Prop                  | Type         | Description                                                                                    |
| --------------------- | ------------ | ---------------------------------------------------------------------------------------------- |
| `clientId`            | `string`     | Required. Your client ID, which is public.                                                     |
| `locale`              | `string`     | Language code for the buttons and One Tap. By default Google uses the language of the browser. |
| `onScriptLoadSuccess` | `() => void` | Runs when the script has loaded.                                                               |
| `onScriptLoadError`   | `() => void` | Runs when the script fails to load, for example because of a content blocker.                  |
| `nonce`               | `string`     | CSP nonce for the script element.                                                              |

`useGoogleOAuth()` returns an object with `clientId`, `locale` and `scriptLoadedSuccessfully`. Do not destructure it, because `scriptLoadedSuccessfully` changes.

### Migrating from `@react-oauth/google`

| React                                                   | Svelte                                                                                  |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `import { GoogleLogin } from '@react-oauth/google'`     | `import { GoogleLogin } from 'svelte-third-parties/google-oauth'`                       |
| `useGoogleOneTapLogin({ onSuccess, disabled })`         | `useGoogleOneTapLogin(() => ({ onSuccess, disabled }))`, so that it follows changes     |
| `const { scriptLoadedSuccessfully } = useGoogleOAuth()` | `const google = useGoogleOAuth()` and `google.scriptLoadedSuccessfully`                 |
| `containerProps={{ className }}`                        | `containerProps={{ class: '…' }}`                                                       |
| The provider loads the script                           | A button, One Tap, `useGoogleLogin` or `useGoogleOAuth` loads it                        |
| `useGoogleLogin({ scope, onSuccess })`                  | The same, or `useGoogleLogin(() => ({ scope, onSuccess }))`, so that it follows changes |

## PayPal

`PayPalOneTimePaymentButton` shows the button of [PayPal](https://developer.paypal.com/) and takes a payment. PayPal loads when the button comes near the viewport, and the page keeps its place free until then. It uses version 6 of the SDK of PayPal. There are also [card fields](#card-fields) on your page, [other ways to pay](#pay-later-cards-without-an-account-and-other-ways-to-pay), [subscriptions](#subscriptions) and [saved accounts](#saving-a-card-or-an-account). For `PayPalButtons`, see [version 5](#version-5-of-the-sdk).

Create an app in the [dashboard of PayPal](https://developer.paypal.com/dashboard/applications/sandbox). It has a client ID, which is public, and a secret, which must never get into the browser:

```svelte
<script>
  import { PayPalOneTimePaymentButton, PayPalProvider } from 'svelte-third-parties/paypal';

  let message = $state('');

  const send = (method, body) => fetch('/orders', { method, body: JSON.stringify(body) });
</script>

<PayPalProvider clientId="XYZ" environment="sandbox">
  <PayPalOneTimePaymentButton
    createOrder={async () => (await send('POST')).json()}
    onApprove={async ({ orderId }) => {
      const response = await send('PUT', { orderId }).catch(() => undefined);
      if (response?.status === 402) throw new Error('PayPal has declined the payment');
      // Also without an answer, because the money may have arrived, and another payment would be a second one
      message = response?.status === 200 ? 'Thank you!' : 'We will tell you when your payment has arrived.';
    }}
    onError={() => (message = 'The payment has failed. Please try again.')}
  />
</PayPalProvider>

<p>{message}</p>
```

Your server creates the order, and captures it when the visitor has approved it. In SvelteKit:

```js
// src/routes/orders/+server.js
import { error, json } from '@sveltejs/kit';
import { PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET } from '$env/static/private';

// For real payments: https://api-m.paypal.com
const API = 'https://api-m.sandbox.paypal.com';

async function post(path, headers, body) {
  const response = await fetch(API + path, { method: 'POST', headers, body });
  const data = await response.json();
  // The bank of the visitor, for example, has declined, so another try can work
  if (data.details?.[0].issue === 'INSTRUMENT_DECLINED') error(402, 'The payment was declined');
  if (!response.ok) error(502, 'PayPal has refused the request');
  return data;
}

async function paypal(path, body) {
  const login = { Authorization: `Basic ${btoa(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`)}` };
  const { access_token } = await post(
    '/v1/oauth2/token',
    login,
    new URLSearchParams({ grant_type: 'client_credentials' })
  );
  const headers = { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' };
  return post(path, headers, body && JSON.stringify(body));
}

// The price comes from the server, because visitors can change what the browser sends
export async function POST() {
  const order = await paypal('/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{ amount: { currency_code: 'USD', value: '10.00' } }]
  });
  // Remember with the order ID what it is for and who has ordered it, for example in your database
  return json({ orderId: order.id });
}

// Takes the money after the visitor has approved the order
export async function PUT({ request }) {
  const { orderId } = await request.json();
  if (!/^\w+$/.test(orderId)) error(400);
  const order = await paypal(`/v2/checkout/orders/${orderId}/capture`);
  const { status } = order.purchase_units[0].payments.captures[0];
  if (status === 'DECLINED' || status === 'FAILED') error(402, 'The payment was declined');
  if (status !== 'COMPLETED') return new Response(null, { status: 202 });
  // The money is there: look up the order, and deliver to the one who has ordered
  return new Response();
}
```

`onApprove` runs in the browser and proves nothing, so deliver only after your server has captured the order. With the status `PENDING` the money can still arrive, and when an answer gets lost, it may be there already. Do not ask the visitor to pay again then. A [webhook](https://developer.paypal.com/api/rest/webhooks/) tells you how it ends.

`environment="sandbox"` is for tests with [accounts that PayPal gives you](https://developer.paypal.com/tools/sandbox/accounts/). PayPal asks for a business account for real payments, and for tests outside the US. For real payments use `production`, the client ID and the secret of your live app, and the other address on the server. The client ID does not select the environment. A page that has loaded one of them cannot use the other until it is loaded anew. With `clientId="test"` you can see the button and open PayPal without an account, but not pay. Card fields and `useEligibleMethods` need a client ID of your own.

The button is 225 pixels wide and 45 pixels high. Change that with CSS that reaches it, for example `:global(paypal-button) { width: 100%; }`.

PayPal opens a window. A `Cross-Origin-Opener-Policy` of `same-origin` cuts the connection to it, so use `same-origin-allow-popups`.

### `PayPalOneTimePaymentButton`

A payment keeps the props that the button has at the click, also when they change while PayPal is open. When the button goes away, PayPal closes.

| Prop                      | Type                         | Description                                                                                                                                                                      |
| ------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createOrder`             | `() => Promise<{ orderId }>` | Creates the order at the click.                                                                                                                                                  |
| `orderId`                 | `string`                     | An order that exists already, in place of `createOrder`.                                                                                                                         |
| `onApprove`               | `(data) => Promise<void>`    | Required. Runs when the visitor has approved the payment, with `orderId` and `payerId`. PayPal waits for the promise, and calls `onError` when it rejects.                       |
| `onCancel`                | `(data) => void`             | Runs when the visitor closes PayPal. `orderId` is missing when the order did not exist yet.                                                                                      |
| `onError`                 | `(error) => void`            | Runs when the payment fails, also when `createOrder` does. Without it, the error is in the console.                                                                              |
| `onComplete`              | `(data) => void`             | Runs last. `paymentSessionState` is `approved`, `canceled` or `error`.                                                                                                           |
| `onShippingAddressChange` | `(data) => Promise<void>`    | Runs when the visitor chooses another address at PayPal. Update the order on your server, or throw one of `data.errors` to refuse the address.                                   |
| `onShippingOptionsChange` | `(data) => Promise<void>`    | The same for the way of shipping.                                                                                                                                                |
| `presentationMode`        | `string`                     | `auto`, the default, opens a window, and a layer on the page when the browser blocks it. The others are `popup`, `modal`, `redirect`, `payment-handler` and `direct-app-switch`. |
| `fullPageOverlay`         | `{ enabled: boolean }`       | Whether PayPal covers the page while its window is open.                                                                                                                         |
| `type`                    | `string`                     | The label: `pay`, the default, `checkout`, `buynow`, `donate` or `subscribe`.                                                                                                    |
| `disabled`                | `boolean`                    | Disables the button.                                                                                                                                                             |
| `commit`                  | `boolean`                    | Whether PayPal tells the visitor that the payment is final, or that it goes on at your page.                                                                                     |
| `savePayment`             | `boolean`                    | Saves the way of payment for the next time, when the order asks for it.                                                                                                          |
| `testBuyerCountry`        | `string`                     | Country of the visitor for tests, only with `sandbox`.                                                                                                                           |

With `presentationMode="redirect"` the visitor leaves the page and comes back to the `return_url` or the `cancel_url` of the order. Both have to show the button again: `onApprove` or `onCancel` runs there. PayPal adds `token` and `PayerID` to the address, so go to another page in `onApprove`. Otherwise it runs again when the visitor reloads the page.

### A PayPal button of your own

`usePayPalOneTimePaymentSession` takes the same options, apart from `type` and `disabled`, in a component inside of the provider:

```svelte
<script>
  import { usePayPalOneTimePaymentSession } from 'svelte-third-parties/paypal';

  let { orderId, onApprove } = $props();

  const session = usePayPalOneTimePaymentSession(() => ({ orderId, onApprove }));
</script>

<button onclick={session.handleClick} disabled={session.isPending || session.error !== null}>Pay with PayPal</button>
```

Pass a function that returns the options when they change. Call `handleClick` directly in the click handler, because browsers block the window otherwise, and do slow work in `createOrder`. `handleCancel()` closes PayPal and runs `onCancel`, and `handleDestroy()` closes it without a call. Do not destructure the object, because `isPending` and `error` change.

With `presentationMode: 'redirect'` and `autoRedirect: { enabled: false }`, `handleClick` resolves with the `redirectURL`, and the page does not move on.

### Card fields

The visitor types the card into your page and needs no account at PayPal. Each field is an `<iframe>` of PayPal, so the card never reaches your code. PayPal offers this [in 37 countries](https://developer.paypal.com/expanded/eligibility), and your account has to be allowed to take cards. The fields load PayPal when they come near the viewport. When the same provider has the button as well, add `paypal-payments` to the `components`:

```svelte
<script>
  import {
    PayPalCardCvvField,
    PayPalCardExpiryField,
    PayPalCardFieldsProvider,
    PayPalCardNumberField,
    PayPalProvider
  } from 'svelte-third-parties/paypal';
  import Pay from './Pay.svelte';
</script>

<PayPalProvider clientId="XYZ" environment="sandbox" components={['card-fields']}>
  <PayPalCardFieldsProvider>
    <PayPalCardNumberField placeholder="Card number" />
    <PayPalCardExpiryField placeholder="MM/YY" />
    <PayPalCardCvvField placeholder="CVV" />
    <Pay />
  </PayPalCardFieldsProvider>
</PayPalProvider>
```

```svelte
<!-- Pay.svelte -->
<script>
  import { usePayPalCardFields, usePayPalCardFieldsOneTimePaymentSession } from 'svelte-third-parties/paypal';

  const card = usePayPalCardFields();
  const { submit } = usePayPalCardFieldsOneTimePaymentSession();

  let message = $state('');
  let paying = $state(false);

  const send = (method, body) => fetch('/orders', { method, body: JSON.stringify(body) });

  async function createOrder() {
    const response = await send('POST');
    return (await response.json()).orderId;
  }

  function retry(reason) {
    message = reason;
    paying = false;
  }

  async function pay() {
    paying = true;
    const result = await submit(createOrder());
    if (result?.state === 'canceled') return retry('');
    if (result?.state !== 'succeeded') return retry('The payment has failed. Please check your card.');
    const response = await send('PUT', { orderId: result.data.orderId }).catch(() => undefined);
    if (response?.status === 402) return retry('The card was declined.');
    // The button stays disabled, also without an answer: the money may have arrived, and another payment would be a second one
    message = response?.status === 200 ? 'Thank you!' : 'We will tell you when your payment has arrived.';
  }
</script>

<button onclick={pay} disabled={paying || card.error !== null}>Pay</button>
<p>{message}</p>
```

The server is that of the first example. What proves the payment is the capture there, as with the button.

`submit` takes the ID of an order or a promise of it, and the options `billingAddress` and `name`. It never rejects. It resolves with the answer of PayPal, whose `state` is `succeeded`, `canceled` when the visitor has closed the check of the bank, or `failed`. Without an answer, for example when a field is empty, it resolves with `undefined`, and `error` of the session has the reason. A call during a payment sends nothing and gets the same answer. When the fields leave the page during a payment, it ends with an `error`. PayPal may have the card by then, so ask your server whether the order is paid.

For 3D Secure, set `payment_source.card.attributes.verification.method` of the [order](https://developer.paypal.com/expanded/3d-secure) to `SCA_WHEN_REQUIRED` or `SCA_ALWAYS`. PayPal then opens the check of the bank on your page, and `data.liabilityShift` says [whether the bank takes over the risk](https://developer.paypal.com/platforms/checkout/advanced/customize/3d-secure/response-parameters). Decide on your server whether to capture, because visitors can change what the browser sends.

`PayPalCardNumberField` is required. `PayPalCardExpiryField`, `PayPalCardCvvField` and `PayPalCardNameField` can come and go, for example with `{#if}`. All of them take these props:

| Prop                                                      | Type     | Description                                                                                                                                         |
| --------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `placeholder`, `label`                                    | `string` | Texts in the field, with at most 20 characters.                                                                                                     |
| `ariaLabel`, `ariaDescription`, `ariaInvalidErrorMessage` | `string` | Texts for screen readers, also with at most 20 characters.                                                                                          |
| `style`                                                   | `object` | Styles inside of the field, which the CSS of your page does not reach, for example `{ input: { fontSize: '1rem' }, '.invalid': { color: 'red' } }`. |
| `containerClassName`, `containerStyles`                   | `string` | Class and CSS of the element around the field. The field is as large as that element, which is 3rem high unless you change it.                      |

Another value of the first three rows draws all fields anew, which empties them. During a payment that waits until its end.

`PayPalCardFieldsProvider` takes `amount`, for example `{ value: '10.00', currencyCode: 'USD' }`, `isCobrandedEligible`, which lets the visitor choose the brand of a card that has two, and these functions: `change`, `focus`, `blur`, `empty`, `notempty`, `validitychange`, `cardtypechange` and `inputsubmit`, which runs at the Enter key. They get `{ data, sender }`: `data.number.isValid` says whether the number is complete, and `data.cards` which cards it can be.

`usePayPalCardFields()` has the `error` when there are no fields, or when PayPal refuses the `amount`. `usePayPalCardFieldsSavePaymentSession()` [saves a card](#saving-a-card-or-an-account) without a payment.

### Which ways to pay the visitor has

`useEligibleMethods` asks PayPal, in a component inside of the provider:

```svelte
<!-- Methods.svelte -->
<script>
  import { useEligibleMethods } from 'svelte-third-parties/paypal';

  const eligible = useEligibleMethods({ payload: { currencyCode: 'USD' } });
</script>

{#if eligible.eligiblePaymentMethods?.isEligible('advanced_cards')}
  <p>You can pay by card.</p>
{/if}
```

The `payload` can have `currencyCode`, `amount` and `paymentFlow`. The names are `paypal`, `venmo`, `paylater`, `credit`, `card`, the button for guests, `advanced_cards`, the card fields, and others. PayPal answers only for the parts in `components`. The object has `eligiblePaymentMethods`, which is `null` until the answer is there, `isLoading` and `error`. Do not destructure it, because they change, and pass a function when the options do. Components that ask for the same share one request.

When your server has already asked `/v2/payments/find-eligible-methods`, pass its answer to the provider as `eligibleMethodsResponse`. `useEligibleMethods` without a `payload` then takes that and sends no request.

PayPal gives the access to card fields and to this list once per page, for the first `clientId`. With another one both have an `error` until the page is loaded anew, while buttons go on working.

### Pay Later, cards without an account, and other ways to pay

These buttons go into a `PayPalProvider` too. They take the props of `PayPalOneTimePaymentButton`, apart from what the table says. Name their part in the `components` of the provider:

| Button                                                                               | Part in `components`    | For                                                                                                                 |
| ------------------------------------------------------------------------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `PayLaterOneTimePaymentButton`                                                       | `paypal-payments`       | Paying later or in installments. No `type`.                                                                         |
| `PayPalCreditOneTimePaymentButton`                                                   | `paypal-payments`       | PayPal Credit. No `type`.                                                                                           |
| `PayPalGuestPaymentButton`                                                           | `paypal-guest-payments` | A card, without an account at PayPal. The form opens below the button. No `type` and no `presentationMode`.         |
| `VenmoOneTimePaymentButton`                                                          | `venmo-payments`        | Venmo, for visitors in the US. No functions for the shipping, and `presentationMode` is `auto`, `popup` or `modal`. |
| `PayPalSubscriptionButton`                                                           | `paypal-subscriptions`  | [Subscriptions](#subscriptions), with `createSubscription`. No `redirect` and no `direct-app-switch`.               |
| `PayPalSavePaymentButton`, `PayPalCreditSavePaymentButton`, `VenmoSavePaymentButton` | the same as for paying  | [Saving an account](#saving-a-card-or-an-account) for later, with `createVaultToken`.                               |

```svelte
<!-- Buttons.svelte -->
<script>
  import {
    PayLaterOneTimePaymentButton,
    PayPalGuestPaymentButton,
    PayPalOneTimePaymentButton,
    useEligibleMethods
  } from 'svelte-third-parties/paypal';

  // `createOrder`, `onApprove` and `onError` of the first example
  const payment = $props();

  useEligibleMethods({ payload: { currencyCode: 'USD', paymentFlow: 'ONE_TIME_PAYMENT' } });
</script>

<PayPalOneTimePaymentButton {...payment} />
<PayLaterOneTimePaymentButton {...payment} />
<PayPalGuestPaymentButton {...payment} />
```

```svelte
<PayPalProvider clientId="XYZ" environment="sandbox" components={['paypal-payments', 'paypal-guest-payments']}>
  <Buttons {createOrder} {onApprove} {onError} />
</PayPalProvider>
```

Pay Later and PayPal Credit show their button only when PayPal offers them to the visitor. They need the answer of `useEligibleMethods` in the same provider, or `eligibleMethodsResponse`, and take no space without it. An `{#if}` around them is not necessary. Around the other buttons, `isEligible` tells whether to show them. The last answer counts, so ask with the `paymentFlow` that your buttons have: `ONE_TIME_PAYMENT`, `RECURRING_PAYMENT` or `VAULT_WITHOUT_PAYMENT`. In our tests PayPal offered Credit only for the last two.

Which of them your account can take [depends on its country](https://developer.paypal.com/expanded/eligibility): Pay Later is for the US, the UK, Germany, France, Italy, Spain and Australia, PayPal Credit for the US and the UK, and Venmo for the US. The test environment shows them to visitors in the US with `testBuyerCountry="US"`.

For buttons of your own there are `usePayLaterOneTimePaymentSession`, `usePayPalCreditOneTimePaymentSession`, `usePayPalGuestPaymentSession`, `useVenmoOneTimePaymentSession`, `usePayPalSubscriptionPaymentSession`, `usePayPalSavePaymentSession`, `usePayPalCreditSavePaymentSession` and `useVenmoSavePaymentSession`. The one for guests needs the button of PayPal, below which it opens the form. PayPal disables that button while the form is open and enables it afterwards, so when there must be no payment, do not call `handleClick`:

```svelte
<script>
  import { usePayPalGuestPaymentSession } from 'svelte-third-parties/paypal';

  let { createOrder, onApprove } = $props();

  const session = usePayPalGuestPaymentSession(() => ({ createOrder, onApprove }));
</script>

<paypal-basic-card-container>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <paypal-basic-card-button bind:this={session.buttonRef.current} onclick={session.handleClick}
  ></paypal-basic-card-button>
</paypal-basic-card-container>
```

With `presentationMode="redirect"` a return for a payment goes to the first button that takes payments, whichever the visitor has used. Give them the same `onApprove`. A return for a saved account goes to the first button that saves one.

### Subscriptions

Create a [plan](https://developer.paypal.com/docs/subscriptions/) at PayPal. Your server creates the subscription with it. Move `API`, `post` and `paypal` of the first example with their imports to `src/lib/server/paypal.js`, and export `paypal` there:

```js
// src/routes/subscriptions/+server.js
import { json } from '@sveltejs/kit';
import { paypal } from '$lib/server/paypal';

export async function POST() {
  const { id } = await paypal('/v1/billing/subscriptions', { plan_id: 'P-XYZ' });
  // Remember with the ID who has subscribed
  return json({ subscriptionId: id });
}
```

```svelte
<PayPalProvider clientId="XYZ" environment="sandbox" components={['paypal-subscriptions']}>
  <PayPalSubscriptionButton
    createSubscription={async () => (await fetch('/subscriptions', { method: 'POST' })).json()}
    onApprove={async () => {
      message = 'Thank you! We will tell you when your subscription has begun.';
    }}
  />
</PayPalProvider>
```

`onApprove` proves nothing here either. Before you deliver, let your server send a GET request to `/v1/billing/subscriptions/ID` at PayPal, with the ID that it has remembered: `status` has to be `ACTIVE`. The `paypal` function above sends only POST requests. A [webhook](https://developer.paypal.com/api/rest/webhooks/) tells you when that changes, for example when the visitor cancels.

### Saving a card or an account

To take payments later without the visitor, save the way to pay. That takes two steps on your server: a setup token before the visitor agrees, and its exchange for a payment token after that. Without the exchange nothing is saved. With the same `paypal` function:

```js
// src/routes/payment-methods/+server.js
import { json } from '@sveltejs/kit';
import { paypal } from '$lib/server/paypal';

export async function POST() {
  const { id } = await paypal('/v3/vault/setup-tokens', {
    payment_source: {
      paypal: {
        usage_type: 'MERCHANT',
        experience_context: { return_url: 'https://example.com/account', cancel_url: 'https://example.com/account' }
      }
    }
  });
  return json({ vaultSetupToken: id });
}

// After the visitor has agreed
export async function PUT({ request }) {
  const { vaultSetupToken } = await request.json();
  const { id } = await paypal('/v3/vault/payment-tokens', {
    payment_source: { token: { id: vaultSetupToken, type: 'SETUP_TOKEN' } }
  });
  // Remember the ID with the account of the visitor. It takes payments, so it must not get into the browser
  return new Response();
}
```

```svelte
<PayPalSavePaymentButton
  createVaultToken={async () => (await fetch('/payment-methods', { method: 'POST' })).json()}
  onApprove={async ({ vaultSetupToken }) => {
    const response = await fetch('/payment-methods', { method: 'PUT', body: JSON.stringify({ vaultSetupToken }) });
    if (!response.ok) throw new Error('The account was not saved');
  }}
/>
```

For a card, the setup token has `payment_source: { card: {} }`, and [card fields](#card-fields) take the place of the button. `usePayPalCardFieldsSavePaymentSession()` has a `submit` that takes the setup token. When its `state` is `succeeded`, send `data.vaultSetupToken` to your server for the exchange. Saving a card needs `clientToken` in place of `clientId`, and a `PayPalCardFieldsProvider` either takes payments or saves cards.

Accept only a setup token that your server has created for the same visitor, and let only visitors who are signed in use both routes. For a payment, create an order with the payment token as `vault_id`, for example `payment_source: { paypal: { vault_id: '…' } }`, or `card` in place of `paypal`.

### `PayPalProvider`

| Prop                                                                                             | Type                        | Description                                                                                                |
| ------------------------------------------------------------------------------------------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `clientId`                                                                                       | `string \| Promise<string>` | Your client ID. PayPal starts when there is one, so it can be `undefined` at first.                        |
| `clientToken`                                                                                    | `string \| Promise<string>` | A client token of your server, in place of `clientId`.                                                     |
| `environment`                                                                                    | `'sandbox' \| 'production'` | Required.                                                                                                  |
| `components`                                                                                     | `string[]`                  | The [parts of PayPal](https://developer.paypal.com/sdk/js/set-up) to load. Default: `['paypal-payments']`. |
| `locale`                                                                                         | `string`                    | For example `en-US`. By default PayPal uses the language of the browser.                                   |
| `pageType`                                                                                       | `string`                    | For the statistics of PayPal, for example `checkout` or `product-details`.                                 |
| `merchantId`, `partnerAttributionId`, `clientMetadataId`, `shopperSessionId`, `testBuyerCountry` | `string`                    | Go to PayPal as they are.                                                                                  |
| `eligibleMethodsResponse`                                                                        | `object`                    | The answer for `useEligibleMethods` from your server.                                                      |
| `debug`                                                                                          | `boolean`                   | Lets PayPal write more to the console.                                                                     |
| `dataNamespace`                                                                                  | `string`                    | Name for the SDK on `window`.                                                                              |
| `nonce`                                                                                          | `string`                    | CSP nonce for the scripts.                                                                                 |

`usePayPal()` loads PayPal after the page and returns an object with `sdkInstance`, `loadingStatus`, which is `pending`, `resolved` or `rejected`, `error`, `isHydrated` and `eligiblePaymentMethods`, the last answer to `useEligibleMethods`. Do not destructure it, because they change. `sdkInstance` has the functions of PayPal that this package has no component for: name their part in `components`, for example `paypal-messages`.

### Version 5 of the SDK

`svelte-third-parties/paypal/sdk-v5` is for version 5 of the SDK. Its `PayPalButtons` shows the buttons for PayPal, cards, Pay Later and other ways to pay in one component, depending on the country of the visitor. Take it to port code that uses these names. PayPal [recommends version 6](https://developer.paypal.com/pay-later/upgrade) for everything else: version 5 gets security patches, but no new features.

```svelte
<script>
  import { PayPalButtons, PayPalScriptProvider } from 'svelte-third-parties/paypal/sdk-v5';

  let message = $state('');

  const send = (method, body) => fetch('/orders', { method, body: JSON.stringify(body) });
</script>

<PayPalScriptProvider options={{ clientId: 'XYZ', currency: 'USD' }}>
  <PayPalButtons
    createOrder={async () => (await (await send('POST')).json()).orderId}
    onApprove={async ({ orderID }) => {
      const response = await send('PUT', { orderId: orderID }).catch(() => undefined);
      if (response?.status === 402) message = 'PayPal has declined the payment. Please try again.';
      else message = response?.status === 200 ? 'Thank you!' : 'We will tell you when your payment has arrived.';
    }}
    onError={() => (message = 'The payment has failed. Please try again.')}
  />
</PayPalScriptProvider>

<p>{message}</p>
```

The server is that of the first example. PayPal can tell from the client ID whether the payment is a test, so the provider needs no `environment`. The `currency` has to be that of the order.

The buttons load PayPal when they come near the viewport. How high they are depends on the visitor, so the content below them moves. Give them a `class` with a `min-height` to keep the place free. A `Cross-Origin-Opener-Policy` of `same-origin` breaks this version as well.

When you change the `options`, for example the currency, or a prop such as `style`, PayPal draws the buttons anew and closes an open payment, so nobody pays with the former settings. Buttons in another `PayPalScriptProvider` stay as they are. A payment keeps the functions that the buttons have at the click.

`PayPalButtons` takes the [options of `paypal.Buttons`](https://developer.paypal.com/sdk/js/reference/#buttons) and more:

| Prop            | Type                                 | Description                                                                                                                                        |
| --------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createOrder`   | `(data, actions) => Promise<string>` | Creates the order on your server and returns its ID.                                                                                               |
| `onApprove`     | `(data, actions) => Promise<void>`   | Runs when the visitor has approved the payment, with `orderID` and `payerID`.                                                                      |
| `onCancel`      | `(data, actions) => void`            | Runs when the visitor closes PayPal.                                                                                                               |
| `onError`       | `(error) => void`                    | Runs when a payment fails, also when `createOrder` does, and when PayPal cannot load or show the buttons. Without it, the error is in the console. |
| `onClick`       | `(data, actions) => void`            | Runs before the payment. Return `actions.reject()` to stop it, for example when a form is not complete.                                            |
| `onInit`        | `(data, actions) => void`            | Runs when the buttons are there. `actions` has `disable` and `enable`.                                                                             |
| `fundingSource` | `string`                             | Shows only the button for one way to pay, for example `FUNDING.CARD`. `FUNDING` is part of the package.                                            |
| `children`      | `Snippet`                            | Shown when the visitor cannot use the button.                                                                                                      |
| `style`         | `object`                             | [Color, shape, label, layout and height](https://developer.paypal.com/sdk/js/reference/#style) of the buttons.                                     |
| `message`       | `object`                             | Shows what a payment in parts costs, for example `{ amount: 100 }`. Needs `messages` in the `components` option.                                   |
| `disabled`      | `boolean`                            | Lets no payment start, and shows the buttons paler.                                                                                                |
| `forceReRender` | `unknown[]`                          | Draws the buttons anew when a value in it changes.                                                                                                 |
| `class`         | `string`                             | For the element around the buttons.                                                                                                                |

`PayPalScriptProvider` takes the [options of the script](https://developer.paypal.com/sdk/js/configuration/) in `options`, written like `disableFunding` and `dataCspNonce`. With `deferLoading` it waits until you call `dispatch`:

```svelte
<script>
  import { usePayPalScriptReducer } from 'svelte-third-parties/paypal/sdk-v5';

  const [paypal, dispatch] = usePayPalScriptReducer();
</script>

{#if paypal.isPending}<p>Loading …</p>{/if}
<button onclick={() => dispatch({ type: 'setLoadingStatus', value: 'pending' })}>Pay</button>
```

Call `usePayPalScriptReducer` in a component inside of the provider. It loads PayPal after the page, unless you use `deferLoading`. `paypal` has `isInitial`, `isPending`, `isResolved`, `isRejected`, `loadingStatusErrorMessage` and `options`. Do not destructure it, because they change. `paypal.sdk` is the SDK, for what this package has no component for: `paypal.sdk.Marks().render('#marks')` works with `marks` in the `components` option.

Neither version touches `window.paypal`, so they do not get in the way of each other after a client-side navigation. PayPal still [advises against both versions on one page](https://developer.paypal.com/pay-later/upgrade), so do not show them together.

### Migrating from `@paypal/react-paypal-js`

`PayPalScriptProvider` and `PayPalButtons` are the names for version 5 of the SDK, in `@paypal/react-paypal-js/sdk-v5` of version 11 and without the path before it:

| React with version 5                                                             | Svelte                                                                                                 |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `import { PayPalButtons } from '@paypal/react-paypal-js'`                        | `import { PayPalButtons } from 'svelte-third-parties/paypal/sdk-v5'`                                   |
| The provider loads PayPal                                                        | Buttons near the viewport or `usePayPalScriptReducer` load it                                          |
| `const [{ isPending }, dispatch] = usePayPalScriptReducer()`                     | `const [paypal, dispatch] = usePayPalScriptReducer()` and `paypal.isPending`                           |
| `dispatch({ type: 'resetOptions', value })`                                      | The same, or change the `options` prop                                                                 |
| `forceReRender={[style]}`                                                        | Not needed for props such as `style`                                                                   |
| `className`                                                                      | `class`                                                                                                |
| `options={{ 'client-id': '…' }}`                                                 | `options={{ clientId: '…' }}`                                                                          |
| `window.paypal`                                                                  | `paypal.sdk`, or `dataNamespace: 'paypal'` in the `options`. Two sets of options cannot share the name |
| `PayPalMarks`, `PayPalMessages`                                                  | `paypal.sdk.Marks(…)`, `paypal.sdk.Messages(…)`                                                        |
| `PayPalCardFieldsProvider`                                                       | The [card fields](#card-fields) of version 6                                                           |
| `PayPalHostedFieldsProvider`, `BraintreePayPalButtons`, `appSwitchWhenAvailable` | No counterpart                                                                                         |
| During a payment, the newest functions run                                       | Those of the click run                                                                                 |

`PayPalProvider` and `PayPalOneTimePaymentButton` are those for version 6, in `@paypal/react-paypal-js` 11, or in `@paypal/react-paypal-js/sdk-v6` of versions 9 and 10. The names of the buttons and of their `use…Session` functions are the same. Apple Pay, Google Pay, the messages about Pay Later and the ways to pay of single countries have no counterpart:

| React with version 6                                                            | Svelte                                                                                                                   |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `import { PayPalProvider } from '@paypal/react-paypal-js'`                      | `import { PayPalProvider } from 'svelte-third-parties/paypal'`                                                           |
| The provider loads PayPal                                                       | A button near the viewport, `usePayPal` or `usePayPalOneTimePaymentSession` loads it                                     |
| `const { loadingStatus } = usePayPal()`                                         | `const paypal = usePayPal()` and `paypal.loadingStatus`                                                                  |
| `usePayPalOneTimePaymentSession({ orderId, … })`                                | The same, or `usePayPalOneTimePaymentSession(() => ({ orderId, … }))`, so that it follows changes                        |
| `<paypal-button onClick={handleClick}>`                                         | `<paypal-button onclick={session.handleClick}>`                                                                          |
| `handleClick` rejects when `createOrder` fails                                  | `onError` runs                                                                                                           |
| `const { submit, submitResponse } = usePayPalCardFieldsOneTimePaymentSession()` | The same with `submit`, which also returns the answer. `submitResponse` needs the object, as in `session.submitResponse` |
| Other options of a card field are ignored                                       | They draw the fields anew                                                                                                |
| `containerStyles={{ height: '3rem' }}`                                          | `containerStyles="height: 3rem"`                                                                                         |
| `const { eligiblePaymentMethods } = useEligibleMethods({ payload })`            | `const eligible = useEligibleMethods({ payload })` and `eligible.eligiblePaymentMethods`                                 |
| `fetchEligibleMethods` of `@paypal/react-paypal-js/server`                      | A request of your server to `/v2/payments/find-eligible-methods`                                                         |
| Other options close PayPal                                                      | An open payment goes on with its own options                                                                             |

## Stripe

`PaymentElement` shows the [payment form of Stripe](https://docs.stripe.com/payments/payment-element), with cards, wallets and the other ways to pay that you have turned on in your account. There are also [fields for single purposes](#the-elements-of-stripe), such as a card or an address.

When Stripe should add up the order, with taxes or shipping, use a Checkout Session, with [the payment page of Stripe](#embeddedcheckout) or [a form of your own](#checkoutelementsprovider).

The script comes from the package of Stripe. It has to be version 10, from 10.3 on:

```sh
npm install @stripe/stripe-js stripe
```

`stripe` is the library for your server. Your account has a [publishable key](https://dashboard.stripe.com/test/apikeys), which visitors can see, and a secret key, which must never get into the browser. Keys with `_test_` in them take no money.

```svelte
<script>
  import { loadStripe } from '@stripe/stripe-js';
  import { Elements, PaymentElement } from 'svelte-third-parties/stripe';

  const loading = loadStripe('pk_test_XYZ');

  let message = $state('');
  let paying = $state(false);

  async function getPayment() {
    const response = await fetch('/payments', { method: 'POST' });
    if (!response.ok) throw new Error('No payment');
    return (await response.json()).clientSecret;
  }

  async function pay(stripe, elements) {
    paying = true;
    message = '';
    try {
      let { error } = await elements.submit();
      if (!error) {
        const clientSecret = await getPayment();
        const confirmParams = { return_url: `${location.origin}/thanks` };
        ({ error } = await stripe.confirmPayment({ elements, clientSecret, confirmParams }));
      }
      message = error?.message ?? '';
    } catch {
      message = 'The payment has failed. Please try again.';
    }
    paying = false;
  }
</script>

<Elements stripe={loading} options={{ mode: 'payment', amount: 1000, currency: 'usd' }}>
  {#snippet children({ stripe, elements })}
    <form
      onsubmit={(event) => {
        event.preventDefault();
        pay(stripe, elements);
      }}
    >
      <PaymentElement />
      <button disabled={!stripe || paying}>Pay $10.00</button>
    </form>
  {/snippet}
</Elements>

<p role="status">{message}</p>
```

Stripe sends the visitor to `return_url` when the payment has worked, so the code after `confirmPayment` only runs when it has not. Your server creates the payment. In SvelteKit:

```js
// src/routes/payments/+server.js
import { json } from '@sveltejs/kit';
import Stripe from 'stripe';
import { STRIPE_SECRET_KEY } from '$env/static/private';
// Your own functions, which find and save the order of the visitor, for example in your database
import { findOrder, saveOrder } from '$lib/server/orders';

const stripe = new Stripe(STRIPE_SECRET_KEY);

export async function POST({ cookies }) {
  const order = await findOrder(cookies);
  let payment = order.paymentId && (await stripe.paymentIntents.retrieve(order.paymentId));

  // The same payment for each try, also when the visitor has left and comes back. A second one could take the money twice.
  // Stripe can cancel a payment after many tries. Nobody can pay that one any more, so it needs a new one
  if (!payment || payment.status === 'canceled') {
    payment = await stripe.paymentIntents.create(
      { amount: order.amount, currency: 'usd', metadata: { order: order.id } },
      { idempotencyKey: `payment-${order.paymentId || order.id}` }
    );
    await saveOrder({ ...order, paymentId: payment.id });
  }
  return json({ clientSecret: payment.client_secret });
}
```

The price comes from your server, because visitors can change what the browser sends. The `amount` is in the smallest unit of the currency, so 1000 are 10 dollars, but 1000 yen. It has to be the same in the `options` and on the server. When it changes, for example with a voucher, change the `options` and the payment on your server.

When Stripe answers the creation with a server error, it repeats that answer for the same `idempotencyKey` for at least a day. The payment may exist all the same, so look for the order in the `metadata` of your payments at Stripe before you create another one. When you find it, save its ID with the order. When you find nothing, look again later, because new payments do not appear in the search at once.

The browser proves nothing, and the visitor can close it before the page behind `return_url` opens. Deliver when your server gets the event `payment_intent.succeeded` through a [webhook](https://docs.stripe.com/webhooks).

Stripe looks for signs of fraud in the whole visit, and therefore [recommends](https://docs.stripe.com/disputes/prevention/advanced-fraud-detection) its script on every page of a shop. Add `import '@stripe/stripe-js';` to the root layout for that. To load it only when `loadStripe` runs, import from `@stripe/stripe-js/pure`.

### `Elements`

| Prop       | Type                              | Description                                                                                                                                                                                                  |
| ---------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `stripe`   | `Promise<Stripe>`                 | Required. The result of `loadStripe`, also after it has loaded, or `null` until you call it. Call `loadStripe` in the script, not in the markup.                                                             |
| `options`  | `StripeElementsOptions`           | The [options for all elements](https://docs.stripe.com/js/elements_object/create): `mode`, `amount` and `currency`, or the `clientSecret` of a payment that exists already, and others such as `appearance`. |
| `onError`  | `(error) => void`                 | Runs when Stripe does not load or refuses an option. Without it, the error is in the console.                                                                                                                |
| `children` | `Snippet<[{ stripe, elements }]>` | Gets the [`stripe`](https://docs.stripe.com/js) object and the [`elements`](https://docs.stripe.com/js/elements_object) object. Both are `null` until Stripe has loaded.                                     |

Stripe gets the options that change, and the visitor keeps what is in the fields. When it refuses one, the former value stays. An option that you leave out keeps its value too, so pass the one that you want.

Another `clientSecret` or another `stripe` draws empty fields. When Stripe refuses the new options, the fields stay away until you pass others, so that nobody pays with the former ones.

Components inside of `Elements` can use both objects as well:

```svelte
<script>
  import { CardElement, useElements, useStripe } from 'svelte-third-parties/stripe';

  const stripe = useStripe();
  const elements = useElements();

  async function save() {
    const card = elements.current.getElement(CardElement);
    const { error, paymentMethod } = await stripe.current.createPaymentMethod({ type: 'card', card });
  }
</script>

<CardElement />
<button disabled={!stripe.current} onclick={save}>Save card</button>
```

### The elements of Stripe

| Component                                                     | Shows                                                                                                                  |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `PaymentElement`                                              | A form with all ways to pay                                                                                            |
| `ExpressCheckoutElement`                                      | Buttons such as Apple Pay, Google Pay, Link and PayPal. Pay in `onConfirm`, which is required, as in the example above |
| `AddressElement`                                              | An address. `options` needs the `mode`, `shipping` or `billing`                                                        |
| `LinkAuthenticationElement`                                   | A field for the email address, with the sign-in to Link                                                                |
| `ContactDetailsElement`                                       | A field for the email address, in place of `LinkAuthenticationElement`                                                 |
| `CardElement`                                                 | A card in one line                                                                                                     |
| `CardNumberElement`, `CardExpiryElement` and `CardCvcElement` | A card in fields of their own                                                                                          |
| `IbanElement`                                                 | A field for a bank account in Europe                                                                                   |
| `PaymentMethodMessagingElement`                               | A hint that the visitor can pay later                                                                                  |

They have the props `id`, `class` and `options`, and the handlers of `@stripe/react-stripe-js`, for example:

| Prop          | Description                                                                                                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `options`     | The [options of the element](https://docs.stripe.com/js/elements_object/create_payment_element). Stripe gets the ones that change.                                                                            |
| `onReady`     | Runs when the fields are there, with the [element](https://docs.stripe.com/js/element), for example for `element.focus()`. That of `ExpressCheckoutElement` gets an event with the `availablePaymentMethods`. |
| `onChange`    | Runs when the visitor changes something. `event.complete` tells whether nothing is missing.                                                                                                                   |
| `onLoadError` | Runs when Stripe cannot show the element, for example because the payment does not exist.                                                                                                                     |
| `onClick`     | Only for `ExpressCheckoutElement`. Has to call `event.resolve` within one second.                                                                                                                             |

Stripe allows each element once in the same `Elements`, and neither `CardElement` beside the single fields for a card nor `ContactDetailsElement` beside `LinkAuthenticationElement`. A second component waits until the first is gone, for example during a transition.

The fields are iframes of Stripe, so your CSS does not reach them. Set [`appearance`](https://docs.stripe.com/elements/appearance-api) in the `options` of `Elements`, or `style` in those of the fields for cards and bank accounts.

### `EmbeddedCheckout`

In a [Checkout Session](https://docs.stripe.com/payments/checkout), Stripe adds up the products of an order itself, with taxes, shipping and promotion codes if you want them. `EmbeddedCheckout` shows the whole payment page of Stripe for it inside of your page:

```svelte
<script>
  import { loadStripe } from '@stripe/stripe-js';
  import { EmbeddedCheckout, EmbeddedCheckoutProvider } from 'svelte-third-parties/stripe';

  const stripe = loadStripe('pk_test_XYZ');

  let message = $state('');

  async function fetchClientSecret() {
    const response = await fetch('/checkout', { method: 'POST' });
    if (!response.ok) throw new Error('No session');
    return (await response.json()).clientSecret;
  }
</script>

<EmbeddedCheckoutProvider
  {stripe}
  options={{ fetchClientSecret }}
  onError={() => (message = 'The payment page does not load. Please try again later.')}
>
  <EmbeddedCheckout />
</EmbeddedCheckoutProvider>

<p role="alert">{message}</p>
```

The session comes from your server:

```js
// src/routes/checkout/+server.js
import { error, json } from '@sveltejs/kit';
import Stripe from 'stripe';
import { STRIPE_SECRET_KEY } from '$env/static/private';
// Your own functions, as in the example above
import { findOrder, saveOrder } from '$lib/server/orders';

const stripe = new Stripe(STRIPE_SECRET_KEY);

export async function POST({ cookies, url }) {
  const order = await findOrder(cookies);
  let session =
    order.sessionId && (await stripe.checkout.sessions.retrieve(order.sessionId, { expand: ['payment_intent'] }));
  // A payment that takes days can fail when the session is complete already. That session takes no other one
  const failed = session?.status === 'complete' && session.payment_intent?.status === 'requires_payment_method';
  if (session?.status === 'complete' && !failed) error(409, 'This order is complete');

  // The same session for each visit, because the visitor could pay two open ones. A session ends after a day
  if (!session || session.status === 'expired' || failed) {
    session = await stripe.checkout.sessions.create(
      {
        ui_mode: 'embedded_page',
        mode: 'payment',
        line_items: [{ price: 'price_XYZ', quantity: 1 }],
        metadata: { order: order.id },
        return_url: `${url.origin}/thanks`
      },
      { idempotencyKey: `checkout-${order.sessionId || order.id}` }
    );
    await saveOrder({ ...order, sessionId: session.id });
  }
  return json({ clientSecret: session.client_secret });
}
```

These names of the `ui_mode` need version `2026-03-25.dahlia` of the Stripe API or a later one, which an older version of the package `stripe` does not use. There, they are `embedded` and `custom`.

After the payment, Stripe sends the visitor to `return_url`. With `redirect_on_completion: 'never'` in its place the visitor stays on your page, and `onComplete` in the `options` runs. In both cases, deliver when your server gets the event `checkout.session.completed` through a [webhook](https://docs.stripe.com/checkout/fulfillment) and its `payment_status` is not `unpaid`. Some ways to pay take days. For those, `checkout.session.async_payment_succeeded` follows, or `checkout.session.async_payment_failed`. After a failure, ask the visitor to pay again. The code above makes a new session then.

| Prop of `EmbeddedCheckoutProvider` | Description                                                                                                                                                                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stripe`                           | Required. As for `Elements`                                                                                                                                                                                                                             |
| `options`                          | Required. `fetchClientSecret` or `clientSecret`, and the [handlers of the page](https://docs.stripe.com/js/embedded_checkout/create), such as `onComplete`. The page appears when there is one of the two, so pass `{ clientSecret: null }` until then. |
| `onError`                          | Runs when Stripe does not load, when it refuses the session or when `fetchClientSecret` fails. Without it, the error is in the console.                                                                                                                 |

`EmbeddedCheckout` has the props `id` and `class`.

Another `clientSecret` or another `stripe` shows the page anew. Another `fetchClientSecret` does not, because it is often a new function with the same content. To call it again after an error, put the provider into a `{#key}` block. The page calls the latest of your handlers, but one that you add later never runs.

Stripe allows one such page at a time. A second one waits until the first is gone, for example during a transition.

### `CheckoutElementsProvider`

This is for a form of your own with a Checkout Session. Use the server code above with `ui_mode: 'elements'`:

```svelte
<script>
  import { browser } from '$app/environment';
  import { loadStripe } from '@stripe/stripe-js';
  import {
    CheckoutElementsProvider,
    ContactDetailsElement,
    PaymentElement
  } from 'svelte-third-parties/stripe/checkout';

  const stripe = loadStripe('pk_test_XYZ');
  // Not while the server renders the page
  const clientSecret = browser ? getClientSecret() : null;

  let message = $state('');
  let paying = $state(false);

  async function getClientSecret() {
    const response = await fetch('/checkout', { method: 'POST' });
    if (!response.ok) throw new Error('No session');
    return (await response.json()).clientSecret;
  }

  async function pay(checkout) {
    paying = true;
    message = '';
    try {
      const result = await checkout.confirm();
      if (result.type === 'error') message = result.error.message;
    } catch {
      message = 'The payment has failed. Please try again.';
    }
    paying = false;
  }
</script>

<CheckoutElementsProvider {stripe} options={{ clientSecret }}>
  {#snippet children(checkoutState)}
    {#if checkoutState.type === 'error'}
      <p role="alert">{checkoutState.error.message}</p>
    {:else}
      <form
        onsubmit={(event) => {
          event.preventDefault();
          pay(checkoutState.checkout);
        }}
      >
        <ContactDetailsElement />
        <PaymentElement />
        <button disabled={checkoutState.type !== 'success' || paying}>
          Pay {checkoutState.checkout?.total.total.amount}
        </button>
      </form>
    {/if}
  {/snippet}
</CheckoutElementsProvider>

<p role="status">{message}</p>
```

Stripe needs an email address, from `ContactDetailsElement`, from `customer_email` of the session or from `checkout.updateEmail()`.

| Prop       | Description                                                                                                                                                                                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `stripe`   | Required. As for `Elements`                                                                                                                                                                                                                                                                                              |
| `options`  | Required. The `clientSecret`, which can be a promise for it, and [others](https://docs.stripe.com/js/custom_checkout/init) such as `elementsOptions` with the `appearance`. Pass `{ clientSecret: null }` until you have one. Stripe gets a new `appearance` and new `fonts`. Another `clientSecret` draws empty fields. |
| `onError`  | Runs when Stripe does not load or refuses the session. Without it, the error is in the console.                                                                                                                                                                                                                          |
| `children` | Gets the same object that `useCheckoutElements()` gives in the components inside                                                                                                                                                                                                                                         |

The `type` of this object is `loading`, `error` or `success`. With `success`, `checkout` has the [session](https://docs.stripe.com/js/custom_checkout/session_object) and the functions that change it. This example needs `allow_promotion_codes: true` in the session:

```svelte
<script>
  import { useCheckoutElements } from 'svelte-third-parties/stripe/checkout';

  const checkoutState = useCheckoutElements();

  let code = $state('');
  let message = $state('');

  async function apply() {
    const result = await checkoutState.checkout.applyPromotionCode(code);
    message = result.type === 'error' ? result.error.message : '';
  }
</script>

{#if checkoutState.type === 'success'}
  <p>Total: {checkoutState.checkout.total.total.amount}</p>
  <input bind:value={code} aria-label="Promotion code" />
  <button type="button" onclick={apply}>Apply</button>
  <p role="alert">{message}</p>
{/if}
```

Read the values from the object, as here. `const { checkout } = useCheckoutElements()` keeps the first value.

These elements are in `svelte-third-parties/stripe/checkout`, with the same props as [the others](#the-elements-of-stripe):

| Component                                            | Shows                                                                                                                                                                               |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PaymentElement`                                     | A form with all ways to pay                                                                                                                                                         |
| `ExpressCheckoutElement`                             | Buttons such as Apple Pay and Google Pay. Call `checkout.confirm({ expressCheckoutConfirmEvent: event })` in `onConfirm`. It has no `onClick` and no handlers for the shipping here |
| `ContactDetailsElement`                              | A field for the email address. To fill it, pass `defaultValues: { email }` in the `options` of the provider                                                                         |
| `BillingAddressElement` and `ShippingAddressElement` | An address each                                                                                                                                                                     |
| `CurrencySelectorElement`                            | A choice between your currency and that of the visitor. Needs `adaptivePricing: { allowed: true }` in the `options` of the provider                                                 |
| `TaxIdElement`                                       | A field for the tax ID of a company. `options` needs the `visibility`, and the session `tax_id_collection`                                                                          |

### Migrating from `@stripe/react-stripe-js`

| React                                                                                                                                   | Svelte                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `import { Elements } from '@stripe/react-stripe-js'`                                                                                    | `import { Elements } from 'svelte-third-parties/stripe'`                            |
| `import { loadStripe } from '@stripe/stripe-js'`                                                                                        | The same                                                                            |
| `const stripe = useStripe()`                                                                                                            | The same, with `stripe.current` in place of `stripe`. `useElements` too             |
| `<ElementsConsumer>`                                                                                                                    | `{#snippet children({ stripe, elements })}` in `Elements`                           |
| `className`                                                                                                                             | `class`                                                                             |
| Another `stripe` or `clientSecret` is ignored                                                                                           | It draws the fields anew                                                            |
| Options that Stripe refuses throw an error                                                                                              | `onError` of `Elements` runs                                                        |
| `<ShippingAddressElement>` in `Elements`                                                                                                | `<AddressElement options={{ mode: 'shipping' }}>`. Stripe has removed the other one |
| `import { … } from '@stripe/react-stripe-js/checkout'`                                                                                  | `import { … } from 'svelte-third-parties/stripe/checkout'`                          |
| `const checkoutState = useCheckoutElements()`                                                                                           | The same, but read the values from `checkoutState`, without destructuring           |
| `useCheckout()`                                                                                                                         | `useCheckoutElements()`                                                             |
| `TaxIdElement` in `Elements`, `TermsElement`, `LinkSignupElement`, `CheckoutForm` and others that Stripe has to turn on for the account | No counterpart. Create them with the functions of Stripe                            |
| Components for Issuing, disclosures and prices                                                                                          | No counterpart                                                                      |

## Calendly

`InlineWidget` shows your [Calendly](https://calendly.com) booking page inside of your page. It needs no script from Calendly, and the booking page loads when it comes near the viewport.

```svelte
<script>
  import { InlineWidget } from 'svelte-third-parties/calendly';

  let { data } = $props();
</script>

<InlineWidget
  url="https://calendly.com/your-name/30min"
  prefill={{ name: data.user.name, email: data.user.email }}
  style="height: 700px"
/>
```

All components for Calendly take these props:

| Prop             | Type           | Description                                                                                                                                         |
| ---------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`            | `string`       | Required. The `https` URL of your scheduling page or of an event type.                                                                              |
| `prefill`        | `Prefill`      | What Calendly fills in: `name`, `firstName`, `lastName`, `email`, `guests`, `customAnswers` (`a1` to `a10`), `location` and `date`.                 |
| `pageSettings`   | `PageSettings` | `hideEventTypeDetails`, `hideLandingPageDetails`, `hideGdprBanner`, `backgroundColor`, `textColor` and `primaryColor`. Colors need a paid plan.     |
| `utm`            | `Utm`          | Campaign of the booking: `utmSource`, `utmMedium`, `utmCampaign`, `utmContent`, `utmTerm` and `salesforce_uuid`. Default: those of your page's URL. |
| `iframeTitle`    | `string`       | Title of the iframe. Default: `Calendly Scheduling Page`.                                                                                           |
| `LoadingSpinner` | `Component`    | Component to show until the booking page has loaded.                                                                                                |

`InlineWidget` also takes `class` and `style` for the element around the booking page, which is 630 pixels high by default.

- Names, email addresses, guests and answers go to Calendly in a message, so they do not appear in the URL of the iframe. When they change, for example after a login, the open booking page takes them over. A value that you remove stays in the open form, because Calendly ignores empty ones.
- `location`, which can be a phone number, and `date` are part of the URL. A change of them loads the booking page again.
- `hideGdprBanner` also hides the choice of cookies from your visitors.
- To set the height to that of the content, use `onPageHeightResize`, see [Calendly events](#calendly-events). While the booking page loads, it reports heights of a few pixels too.

### Popups

`PopupButton` is a button that opens the booking page in a popup. `PopupWidget` is one that floats in the corner of the window. Nothing loads before the click:

```svelte
<script>
  import { PopupButton, PopupWidget } from 'svelte-third-parties/calendly';
</script>

<PopupButton url="https://calendly.com/your-name/30min" text="Book a call" class="button" />
<PopupWidget url="https://calendly.com/your-name/30min" text="Talk to us" color="#0b5cff" />
```

| Prop        | Component     | Type      | Description                                                                                        |
| ----------- | ------------- | --------- | -------------------------------------------------------------------------------------------------- |
| `text`      | Both          | `string`  | Text of the button. Required for `PopupButton`. Default of `PopupWidget`: `Schedule time with me`. |
| `color`     | `PopupWidget` | `string`  | Color of the button. Default: `#00a2ff`.                                                           |
| `textColor` | `PopupWidget` | `string`  | Color of the text. Default: `#ffffff`.                                                             |
| `branding`  | `PopupWidget` | `boolean` | Adds "powered by Calendly".                                                                        |

`PopupButton` passes other attributes, such as `class` and `disabled`, to the button. It runs your `onclick` too, for example to send an event to your analytics.

To open the popup from an element of your own, use `PopupModal`:

```svelte
<script>
  import { PopupModal } from 'svelte-third-parties/calendly';

  let open = $state(false);
</script>

<button onclick={() => (open = true)}>Book a call</button>
<PopupModal url="https://calendly.com/your-name/30min" bind:open />
```

`onModalClose` runs when the visitor closes the popup. The Escape key, a click outside and the button in the corner do so.

### Calendly events

`useCalendlyEventListener` runs your handlers for the events of all booking pages in the page. Call it at the top level of a component:

```svelte
<script>
  import { InlineWidget, useCalendlyEventListener } from 'svelte-third-parties/calendly';

  useCalendlyEventListener({
    onEventScheduled: (event) => console.log(event.data.payload.invitee.uri)
  });
</script>

<InlineWidget url="https://calendly.com/your-name/30min" />
```

| Handler                 | Runs when                                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `onProfilePageViewed`   | The visitor sees the list of your event types.                                                 |
| `onEventTypeViewed`     | The visitor sees an event type.                                                                |
| `onDateAndTimeSelected` | The visitor has chosen a date and a time.                                                      |
| `onEventScheduled`      | The booking is made. `event.data.payload` has the `uri` of the `event` and of the `invitee`.   |
| `onPageHeightResize`    | The height of the booking page changes. `event.data.payload.height` is a string like `1200px`. |

The browser reports a booking, so a visitor can make one up. For anything that counts, such as access to a product, use the [webhooks](https://developer.calendly.com/docs/api-guides/receive-data-from-scheduled-events-in-real-time-with-webhook-subscriptions) of Calendly on your server.

### Migrating from `react-calendly`

| React                                  | Svelte                                                                          |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| `import { … } from 'react-calendly'`   | `import { … } from 'svelte-third-parties/calendly'`                             |
| `styles={{ height: '700px' }}`         | `style="height: 700px"`                                                         |
| `className`                            | `class`. On `InlineWidget` it keeps the default size unless your class sets one |
| `rootElement`                          | Not needed                                                                      |
| `open={isOpen}` with `onModalClose`    | The same, or `bind:open={isOpen}`                                               |
| Name, addresses and answers in the URL | Sent in a message                                                               |

## Cal.com

`Cal` shows your [Cal.com](https://cal.com) booking page inside of your page. The script of Cal.com and the booking page load when it comes near the viewport.

```svelte
<script>
  import { Cal } from 'svelte-third-parties/cal';
</script>

<Cal
  calLink="your-name/30min"
  config={{ layout: 'month_view' }}
  ui={{ cssVarsPerTheme: { light: { 'cal-brand': '#0b5cff' }, dark: { 'cal-brand': '#7aa7ff' } } }}
/>
```

| Prop         | Type                        | Description                                                                                                                                                                                                  |
| ------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `calLink`    | `string`                    | Required. The part of the link after `cal.com/`.                                                                                                                                                             |
| `config`     | `CalConfig`                 | `layout` (`month_view`, `week_view` or `column_view`), `theme` (`light`, `dark` or `auto`), and what Cal.com fills in, such as `name`, `email`, `notes` and `guests`. A change loads the booking page again. |
| `ui`         | `CalUi`                     | The look, which can change while the booking page is open: `theme`, `layout`, `hideEventTypeDetails` and `cssVarsPerTheme`.                                                                                  |
| `onEvent`    | `(event: CalEvent) => void` | Runs with what happens in the booking page, see [Cal.com events](#calcom-events).                                                                                                                            |
| `onError`    | `(error: Error) => void`    | Runs when the script fails to load, for example because of a content blocker. Show a link to the booking page then.                                                                                          |
| `namespace`  | `string`                    | Name of this booking page for [`getCalApi`](#popups-and-other-instructions).                                                                                                                                 |
| `calOrigin`  | `string`                    | Origin of a Cal.com that you host yourself, for example `https://cal.example.com`.                                                                                                                           |
| `embedJsUrl` | `string`                    | URL of its `embed.js`. A page has only one, so the first that loads is used for every booking page.                                                                                                          |
| `initConfig` | `object`                    | `debug` and `uiDebug` of Cal.com.                                                                                                                                                                            |
| `nonce`      | `string`                    | CSP nonce for the script element.                                                                                                                                                                            |

Other attributes, such as `class` and `style`, go to the element around the booking page.

- The values of `config` are part of the URL of the iframe, names and email addresses too. Cal.com reads them from there.
- The booking page is as high as its content: about 570 pixels on a wide screen, which the component keeps free, and more than 2,000 pixels on a phone. To let it scroll inside of a frame instead, set `style="height: 700px; overflow: auto"`.

### Popups and other instructions

`getCalApi` loads the script and returns the function that takes the [instructions of Cal.com](https://cal.com/help/embedding/embed-instructions). With `modal` it opens the booking page in a popup:

```svelte
<script>
  import { getCalApi } from 'svelte-third-parties/cal';

  async function book() {
    try {
      const cal = await getCalApi({ namespace: 'popup' });
      cal('modal', { calLink: 'your-name/30min' });
    } catch {
      location.href = 'https://cal.com/your-name/30min';
    }
  }
</script>

<button onclick={book}>Book a call</button>
```

Here nothing loads before the click. When you call `getCalApi` in `onMount`, the script loads with the page. After that the `data-cal-link` attributes of Cal.com work too, and `floatingButton` adds a button in the corner of the window. It stays there on every page, so add it once, in the root layout:

```js
onMount(async () => {
  const cal = await getCalApi();
  cal('floatingButton', { calLink: 'your-name/30min', buttonText: 'Book a call' });
});
```

`getCalApi` takes `namespace`, `embedJsUrl` and `nonce`. It rejects when the script fails to load, and the next call tries again. Call it in the browser only: in an event handler, `onMount` or `$effect`.

A namespace holds one booking page at a time, and its events and its look belong to everything in it. Without a `namespace`, a second `Cal` in the page gets one of its own. `Cal` does not see the booking pages that a snippet or `cal('inline', …)` adds, and stays empty in the same namespace, so give one of the two a `namespace`. Set it when you call `getCalApi` for one of several, and use a different one for popups.

### Cal.com events

```svelte
<Cal
  calLink="your-name/30min"
  onEvent={(event) => {
    if (event.type === 'bookingSuccessfulV2') console.log(event.data.uid);
  }}
/>
```

| `event.type`                    | Runs when                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------- |
| `linkReady`                     | The booking page has loaded.                                                                       |
| `linkFailed`                    | It cannot be shown, for example because the link does not exist. `event.data.code` has the reason. |
| `bookingSuccessfulV2`           | The booking is made. `event.data` has `uid`, `status`, `startTime`, `endTime` and more.            |
| `rescheduleBookingSuccessfulV2` | The visitor has moved the booking.                                                                 |
| `bookingCancelled`              | The visitor has canceled the booking.                                                              |

Cal.com describes [all events](https://cal.com/help/embedding/embed-events). For the events of a popup, use `cal('on', { action: 'bookingSuccessfulV2', callback })` with the function from `getCalApi`, where the event is in `detail`.

The browser reports a booking, so a visitor can make one up. For anything that counts, such as access to a product, use the [webhooks](https://cal.com/help/webhooks) of Cal.com on your server.

### Migrating from `@calcom/embed-react`

| React                                                           | Svelte                                                                                                                                  |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `import Cal, { getCalApi } from '@calcom/embed-react'`          | `import { Cal, getCalApi } from 'svelte-third-parties/cal'`                                                                             |
| `useEffect` with `getCalApi` and `cal('ui', …)`                 | The `ui` prop, which leaves the script waiting for the viewport. `getCalApi` in `onMount` works too and loads it with the page          |
| `cal('on', { action, callback })`                               | The same, or the `onEvent` prop. It gets what the callback has in `event.detail`, for all events, so [check the `type`](#calcom-events) |
| `style={{ width: '100%', height: '100%', overflow: 'scroll' }}` | Not needed                                                                                                                              |
| `className`                                                     | `class`                                                                                                                                 |

## Typeform

`Widget` shows a form of [Typeform](https://www.typeform.com) inside of your page. It needs no script from Typeform, and the form loads when it comes near the viewport.

```svelte
<script>
  import { Widget } from 'svelte-third-parties/typeform';
</script>

<Widget
  id="your-form-id"
  hidden={{ plan: 'pro' }}
  style="height: 600px"
  onSubmit={({ responseId }) => console.log(responseId)}
/>
```

The ID is the last part of the address of your form, after `/to/`. Typeform shows forms only on pages with HTTPS and on `localhost`.

### Forms in a popup

`PopupButton` opens the form in the middle of the window, `SliderButton` at its side. Nothing loads before the click:

```svelte
<script>
  import { PopupButton, SliderButton } from 'svelte-third-parties/typeform';
</script>

<PopupButton id="your-form-id" class="button" autoClose={2000}>Give feedback</PopupButton>
<SliderButton id="your-form-id" position="left">Contact us</SliderButton>
```

The Escape key and the button in the corner close the form, and the focus goes back to your button. In a window up to 480 pixels wide, or less than 428 pixels high, the form fills the screen.

`Popover` adds a round button to the corner of the window, and `Sidetab` a tab to its right edge. In a larger window the form opens beside your page, which the visitor can still use:

```svelte
<script>
  import { Popover } from 'svelte-third-parties/typeform';
</script>

<Popover id="your-form-id" tooltip="Any questions?" notificationDays={7} />
```

Place it once, for example in the root layout. The button appears when the JavaScript of your page has started.

### Forms that open by themselves

With `open` each of the four popups opens by itself, once for each time the component appears:

```svelte
<script>
  import { PopupButton } from 'svelte-third-parties/typeform';
</script>

<PopupButton id="your-form-id" open="scroll" openValue={60} preventReopenOnClose />
```

| `open`   | Opens                                                 | `openValue`                                                  |
| -------- | ----------------------------------------------------- | ------------------------------------------------------------ |
| `load`   | At once                                               | Not used                                                     |
| `time`   | After some time                                       | Milliseconds                                                 |
| `scroll` | When the visitor has scrolled this far, or to the end | Percent of the page. Without it only the end counts          |
| `exit`   | When the mouse leaves the page towards the top        | Distance from the top of the window in pixels, such as `20`. |

- `PopupButton` and `SliderButton` show no button when they have `open` and no content.
- In a layout that stays while the visitor moves between pages, that means once until the site loads again. In a page it happens again when the visitor comes back to that page. With `preventReopenOnClose` it does not after the visitor has closed the form.
- When the visitor opens the form first, it does not open by itself any more.
- `Popover` and `Sidetab` do not take the focus from a visitor who is typing in your page. The other two, and every form in a small window, cover the page and take it.
- A finger on a touch screen does not count for `exit`, only a mouse or a pen.

### Props of the forms

`Widget`:

| Prop              | Type                | Description                                                                                                    |
| ----------------- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| `class`, `style`  | `string`            | For the element around the form, which is 500 pixels high by default.                                          |
| `width`, `height` | `number \| string`  | Size of that element. Numbers are pixels.                                                                      |
| `autoResize`      | `boolean \| string` | Follows the height of each question. `"300,600"` sets the least and the greatest height in pixels.             |
| `fullScreen`      | `boolean`           | Covers the page with the form.                                                                                 |
| `inlineOnMobile`  | `boolean`           | Keeps the form in its place on phones. Without it a start screen is there, and the form then fills the screen. |
| `lazy`            | `boolean`           | Default: `true`. With `false` the form loads at once.                                                          |
| `autoFocus`       | `boolean`           | Moves the focus into the form when it is ready. Use it only on pages where the form is the main content.       |
| `keepSession`     | `boolean`           | Lets the visitor go on with the same question after closing the form that fills a phone.                       |

`PopupButton` and `SliderButton`:

| Prop              | Component      | Type               | Description                                                                        |
| ----------------- | -------------- | ------------------ | ---------------------------------------------------------------------------------- |
| `class`, `style`  | Both           | `string`           | For the button.                                                                    |
| `buttonProps`     | Both           | `object`           | Other attributes for the button. Your `onclick` runs too.                          |
| `as`              | Both           | `string`           | Another element in place of the `button`, such as `a`.                             |
| `size`            | `PopupButton`  | `number`           | Size in percent of the window. Default: `100`, which leaves a border of 40 pixels. |
| `width`, `height` | `PopupButton`  | `number \| string` | Size of the popup, when both are there.                                            |
| `position`        | `SliderButton` | `string`           | `right`, the default, or `left`.                                                   |
| `width`           | `SliderButton` | `number \| string` | Default: 800 pixels.                                                               |

`Popover` and `Sidetab`:

| Prop                                | Component | Type                         | Description                                                                                                                                     |
| ----------------------------------- | --------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `width`, `height`                   | Both      | `number \| string`           | Size of the form. Default: 400 and 580 pixels. A small window makes it smaller.                                                                 |
| `buttonColor`                       | Both      | `string`                     | Color of the button. Default: `#3a7685`. The icon and the text are black on light colors and white on dark ones.                                |
| `customIcon`                        | Both      | `string \| Snippet`          | In place of the speech bubble: the address of an image, which starts with `https://`, `/` or `./`, a short text such as an emoji, or a snippet. |
| `buttonProps`                       | Both      | `object`                     | Other attributes for the button. The `aria-label` of the `Popover` is `Open form` by default.                                                   |
| `tooltip`                           | `Popover` | `string \| Snippet`          | Message beside the button, until the visitor opens the form or hides the message.                                                               |
| `notificationDays`                  | `Popover` | `number`                     | Shows a dot on the button. After the visitor has opened the form, it stays away for so many days. The browser keeps that in `localStorage`.     |
| `buttonText`                        | `Sidetab` | `string \| Snippet`          | Default: `Launch me`.                                                                                                                           |
| `buttonTextColor`, `buttonTextSize` | `Sidetab` | `string`, `number \| string` | Color of the text and the icon, and their size.                                                                                                 |
| `buttonWidth`, `buttonHeight`       | `Sidetab` | `number \| string`           | Size of the tab as the visitor sees it. Default: 48 pixels, and as high as the text needs.                                                      |
| `buttonAlign`                       | `Sidetab` | `string`                     | Where the tab is at the form: `top`, `center`, the default, or `bottom`.                                                                        |
| `top`, `bottom`                     | `Sidetab` | `number \| string`           | Distance between the form and that edge of the window. By default the form is in the middle.                                                    |

`PopupButton`, `SliderButton`, `Popover` and `Sidetab`:

| Prop                   | Type                | Description                                                                                                                         |
| ---------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `autoClose`            | `boolean \| number` | Closes the form after the visitor has sent it, with a number after so many milliseconds. The least is 500.                          |
| `keepSession`          | `boolean`           | Lets the visitor go on with the same question after closing the form.                                                               |
| `open`, `openValue`    | `string`, `number`  | Open the form by itself, as described above.                                                                                        |
| `preventReopenOnClose` | `boolean`           | After the visitor has closed the form, it does not open by itself any more until the browser is closed. Sets a cookie on your site. |
| `respectOpenModals`    | `'all' \| 'same'`   | Does not open the form by itself while another one is open in a popup: `all` for any form, `same` for one with the same ID.         |

All of them take these props:

| Prop                                | Type                     | Description                                                                                                                                                                      |
| ----------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                | `string`                 | Required. The ID of the form, or its whole `https` address.                                                                                                                      |
| `region`                            | `'us' \| 'eu'`           | Where the data of your account is. Default: `us`.                                                                                                                                |
| `domain`                            | `string`                 | Your own domain for forms. Use the current one: a former one leads to another address, on the way the hidden fields get lost, and a CSP has to allow both.                       |
| `hidden`                            | `Record<string, string>` | Values for the [hidden fields](https://help.typeform.com/hc/en-us/articles/360052676612-using-hidden-fields) of the form.                                                        |
| `preselect`                         | `Record<string, string>` | Answers the first question: the reference of the question and that of the answer.                                                                                                |
| `transitiveSearchParams`            | `boolean \| string[]`    | Passes on parameters in the URL of your page as hidden fields: all of them, or the ones you list.                                                                                |
| `tracking`                          | `Record<string, string>` | Parameters such as `utm_source`.                                                                                                                                                 |
| `hubspot`                           | `boolean`                | Adds the page and the visitor of HubSpot as hidden fields.                                                                                                                       |
| `shareGaInstance`                   | `boolean \| string`      | Lets the Google Analytics of the form count the same visitor as your page. With several measurement IDs, pass the one to use.                                                    |
| `opacity`                           | `number`                 | Opacity of the background, from 0 to 100.                                                                                                                                        |
| `hideHeaders`, `hideFooter`         | `boolean`                | Hides the header of long questions, or the progress bar and the navigation.                                                                                                      |
| `disableScroll`, `noScrollbars`     | `boolean`                | Keeps scrolling from changing the question, or hides the scrollbars.                                                                                                             |
| `noHeading`                         | `boolean`                | Keeps `h1` elements out of the form. Default: `true` when your page has one.                                                                                                     |
| `forceTouch`                        | `boolean`                | Shows the form as on a phone.                                                                                                                                                    |
| `redirectTarget`                    | `string`                 | Where the form opens the address that follows it: `_parent`, the default and `_top` leave your page, `_self` stays in the form, `_blank` opens a tab, which some browsers block. |
| `enableSandbox`                     | `boolean`                | For tests: Typeform does not save the answers.                                                                                                                                   |
| `disableTracking`                   | `boolean`                | Turns off the tracking of Typeform.                                                                                                                                              |
| `source`, `medium`, `mediumVersion` | `string`                 | Where the answers come from in the statistics of Typeform. Default of `source`: the host of your page.                                                                           |
| `iframeProps`                       | `object`                 | Attributes for the iframe. Its `title` is `Typeform` by default, and its `allow` lets the form ask for the camera and the microphone, for answers as a video.                    |

They also take these handlers:

| Handler               | Gets                      | Runs when                                                                                          |
| --------------------- | ------------------------- | -------------------------------------------------------------------------------------------------- |
| `onReady`             | `{ formId, isClosed }`    | The form is there. `isClosed` says that it takes no answers.                                       |
| `onStarted`           | `{ formId, responseId }`  | The visitor has given the first answer.                                                            |
| `onQuestionChanged`   | `{ formId, ref }`         | Another question is there.                                                                         |
| `onHeightChanged`     | `{ formId, ref, height }` | The height of the question changes. Typeform reports it only with `autoResize`.                    |
| `onSubmit`            | `{ formId, responseId }`  | The visitor has sent the form.                                                                     |
| `onEndingButtonClick` | `{ formId, ref }`         | The visitor uses the button of the last screen. With this handler the button opens nothing itself. |
| `onDuplicateDetected` | `{ formId }`              | The visitor has answered as often as the form allows.                                              |
| `onClose`             | Nothing                   | A popup or the form that fills a phone is closed.                                                  |

- Another value for the form, such as a hidden field, loads the form again. New objects with the same values and other handlers do not.
- Hidden fields stay out of the request for the page of the form, but Typeform saves them with the answer. Visitors can change them, so do not rely on them for anything that counts.
- The browser reports `onSubmit`, so a visitor can make it up. For anything that counts, use the [webhooks](https://www.typeform.com/developers/webhooks/) of Typeform on your server.
- `bind:this` gives you `refresh()` and `focus()`, and for the four popups `open()`, `close()` and `toggle()`.

### Migrating from `@typeform/embed-react`

| React                                           | Svelte                                                                    |
| ----------------------------------------------- | ------------------------------------------------------------------------- |
| `import { … } from '@typeform/embed-react'`     | `import { … } from 'svelte-third-parties/typeform'`                       |
| `style={{ height: '600px' }}`                   | `style="height: 600px"`                                                   |
| `className`                                     | `class`                                                                   |
| `embedRef={ref}` with `ref.current.open()`      | `bind:this={popup}` with `popup.open()`                                   |
| `buttonProps={{ onClick }}` in place of opening | `buttonProps={{ onclick }}` runs before the form opens                    |
| `Widget` loads at once, `lazy` changes that     | `Widget` waits until it is near the viewport, `lazy={false}` changes that |
| `Widget` has no height of its own               | 500 pixels, unless you set one                                            |
| `container`                                     | Not needed                                                                |
| `Popover` is at least 360 pixels wide and high  | 400 by 580 pixels, unless you set `width` and `height`                    |
| HTML in `customIcon`, `buttonText` or `tooltip` | A snippet. A string is shown as text                                      |
| `buttonProps={{ ariaLabel }}`                   | `buttonProps={{ 'aria-label': … }}`                                       |

## Other scripts

`Script` loads the script of a service that has no component here, such as a chat widget or another analytics tool. It works like [`next/script`](https://nextjs.org/docs/app/api-reference/components/script).

```svelte
<script>
  import Script from 'svelte-third-parties/script';
</script>

<Script src="https://example.com/widget.js" data-site="ABCDEFGH" trigger="idle" />
```

| Prop       | Type                                 | Description                                                                                                                |
| ---------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `src`      | `string`                             | Required. URL of the script.                                                                                               |
| `trigger`  | `'idle' \| 'interaction'`            | Loads the script later, see [Load the scripts later](#load-the-scripts-later).                                             |
| `strategy` | `'afterInteractive' \| 'lazyOnload'` | The names of `next/script`. `lazyOnload` is the same as `trigger="idle"`.                                                  |
| `onLoad`   | `(event: Event) => void`             | Runs once, when the script has loaded.                                                                                     |
| `onReady`  | `() => void`                         | Runs when the script has loaded, and again each time the component is rendered after a navigation.                         |
| `onError`  | `(event: Event) => void`             | Runs when the script fails to load, for example because of a content blocker. The next `Script` with this URL tries again. |

Other attributes, such as `id`, `nonce` and `data-*`, are passed to the script element.

- A page loads each URL once, also when several components use it. The attributes of the first one apply, `integrity` included. The script stays when the component is removed.
- For a service that has a component here, use that component. When `Script` loads the same URL first, the component skips its setup, the consent defaults included. The script of AdSense for [Auto ads](#auto-ads) is an exception.
- When other code has already added a script with this URL, `Script` does not add it again. `onLoad` and `onReady` then run once the page has loaded, even if that script is still loading or has failed.
- When the snippet of a service also contains inline code, for example a function that queues calls, put that code in `$effect.pre`. It runs before the script.
- To wait for something else, such as the consent of the visitor, render `Script` inside `{#if}`.

## Rendering and Content Security Policy

`GoogleTagManager`, `GoogleAnalytics`, `MetaPixel`, `TikTokPixel`, `PlausibleProvider`, `UmamiAnalytics`, `FathomAnalytics`, `MatomoAnalytics`, `MatomoTagManager`, `MicrosoftClarity`, `CloudflareWebAnalytics`, `PostHogProvider`, `MixpanelProvider`, `Adsense`, `Script`, `Map`, `ReCAPTCHA`, `GoogleReCaptchaProvider`, `HCaptcha`, `HCaptchaProvider`, `Turnstile`, `GoogleLogin`, One Tap, `useGoogleLogin`, `PayPalOneTimePaymentButton`, `usePayPalOneTimePaymentSession`, the other buttons and functions for PayPal, `PayPalCardFieldsProvider`, `useEligibleMethods`, `PayPalButtons`, `Elements`, `CheckoutElementsProvider` and `EmbeddedCheckoutProvider` of Stripe and `Cal` add their scripts from the client, so they do nothing on pages with `csr = false`. `MapContainer` shows only its `placeholder` there. The components for Calendly and Typeform show no booking page and no form there either, and `Tweet` and `InstagramEmbed` only their link.

A loaded script stays active until the next full page load, also on routes that do not render its component. The Meta Pixel, for example, counts the client-side navigations to those routes too. To track only some routes, make the links that leave them load the page in full. In SvelteKit, set [`data-sveltekit-reload`](https://svelte.dev/docs/kit/link-options#data-sveltekit-reload) on them.

They render no inline scripts, so `script-src` needs neither `'unsafe-inline'` nor a nonce for this package. Allow these sources for the components you use. With `'strict-dynamic'`, these components do not need their `script-src` sources, because the scripts of your app, which the policy has to trust already, add them:

| Component                                                                                                                                                                                                                       | Directive                                             | Source                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `GoogleTagManager`, `GoogleAnalytics`                                                                                                                                                                                           | `script-src`                                          | `https://www.googletagmanager.com`                                                                                             |
| `MetaPixel`                                                                                                                                                                                                                     | `script-src`                                          | `https://connect.facebook.net`                                                                                                 |
| `MetaPixel`                                                                                                                                                                                                                     | `img-src`, `connect-src`                              | `https://www.facebook.com`                                                                                                     |
| `TikTokPixel`                                                                                                                                                                                                                   | `script-src`                                          | `https://analytics.tiktok.com`                                                                                                 |
| `TikTokPixel`                                                                                                                                                                                                                   | `connect-src`                                         | `https://analytics.tiktok.com https://analytics-ipv6.tiktokw.us`                                                               |
| `PlausibleProvider`                                                                                                                                                                                                             | `script-src`, `connect-src`                           | `https://plausible.io`                                                                                                         |
| `UmamiAnalytics`                                                                                                                                                                                                                | `script-src`                                          | `https://cloud.umami.is`                                                                                                       |
| `UmamiAnalytics`                                                                                                                                                                                                                | `connect-src`                                         | `https://gateway.umami.is`                                                                                                     |
| `FathomAnalytics`                                                                                                                                                                                                               | `script-src`, `img-src`, `connect-src`                | `https://cdn.usefathom.com`                                                                                                    |
| `MatomoAnalytics`                                                                                                                                                                                                               | `script-src`, `img-src`, `connect-src`                | The host of `url`                                                                                                              |
| `MatomoTagManager`                                                                                                                                                                                                              | `script-src`, `img-src`, `connect-src`                | The hosts of your Matomo and of the container, and those that its tags need                                                    |
| `MicrosoftClarity`                                                                                                                                                                                                              | `script-src`                                          | `https://www.clarity.ms https://scripts.clarity.ms`                                                                            |
| `MicrosoftClarity`                                                                                                                                                                                                              | `connect-src`                                         | `https://*.clarity.ms`                                                                                                         |
| `MicrosoftClarity`                                                                                                                                                                                                              | `img-src`                                             | `https://*.clarity.ms https://c.bing.com`                                                                                      |
| `CloudflareWebAnalytics`                                                                                                                                                                                                        | `script-src`                                          | `https://static.cloudflareinsights.com`                                                                                        |
| `CloudflareWebAnalytics`                                                                                                                                                                                                        | `connect-src`                                         | `https://cloudflareinsights.com`                                                                                               |
| `PostHogProvider`                                                                                                                                                                                                               | `script-src`, `connect-src`                           | `https://*.posthog.com`                                                                                                        |
| `PostHogProvider` with session replay                                                                                                                                                                                           | `worker-src`                                          | `blob: data:`                                                                                                                  |
| `MixpanelProvider`                                                                                                                                                                                                              | `connect-src`                                         | `https://*.mixpanel.com`                                                                                                       |
| `Script`                                                                                                                                                                                                                        | `script-src`                                          | The host of `src`                                                                                                              |
| `YouTubeEmbed`                                                                                                                                                                                                                  | `script-src`                                          | `https://www.youtube.com`                                                                                                      |
| `YouTubeEmbed`                                                                                                                                                                                                                  | `frame-src`                                           | `https://www.youtube-nocookie.com`                                                                                             |
| `YouTubeEmbed`                                                                                                                                                                                                                  | `img-src`                                             | `https://i.ytimg.com data:`                                                                                                    |
| `VimeoEmbed`                                                                                                                                                                                                                    | `frame-src`                                           | `https://player.vimeo.com`                                                                                                     |
| `VimeoEmbed`                                                                                                                                                                                                                    | `img-src`                                             | `https://i.vimeocdn.com`                                                                                                       |
| `VimeoEmbed`                                                                                                                                                                                                                    | `connect-src`                                         | `https://vimeo.com`                                                                                                            |
| `Tweet`                                                                                                                                                                                                                         | `script-src`, `frame-src`                             | `https://platform.twitter.com`                                                                                                 |
| `InstagramEmbed`                                                                                                                                                                                                                | `frame-src`                                           | `https://www.instagram.com`                                                                                                    |
| `VimeoEmbed` with `events` or `getPlayer()`                                                                                                                                                                                     | `script-src`                                          | `https://player.vimeo.com`                                                                                                     |
| `GoogleMapsEmbed`                                                                                                                                                                                                               | `frame-src`                                           | `https://www.google.com`                                                                                                       |
| `Map`, `PlaceAutocomplete`, `useAutocompleteSuggestions`, `useMapsLibrary`                                                                                                                                                      | `script-src`                                          | `https://*.googleapis.com https://*.gstatic.com blob:`                                                                         |
| `Map`, `PlaceAutocomplete`                                                                                                                                                                                                      | `img-src`                                             | `https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.googleusercontent.com data:`                    |
| `Map`, `PlaceAutocomplete`, `useAutocompleteSuggestions`, `useMapsLibrary`                                                                                                                                                      | `connect-src`                                         | `https://*.googleapis.com https://*.gstatic.com https://*.google.com data: blob:`                                              |
| `Map`, `PlaceAutocomplete`                                                                                                                                                                                                      | `style-src`                                           | `'unsafe-inline' https://fonts.googleapis.com`                                                                                 |
| `Map`, `PlaceAutocomplete`                                                                                                                                                                                                      | `font-src`                                            | `https://fonts.gstatic.com`                                                                                                    |
| `Map`                                                                                                                                                                                                                           | `frame-src`                                           | `https://*.google.com`                                                                                                         |
| `Map`                                                                                                                                                                                                                           | `worker-src`                                          | `blob:`                                                                                                                        |
| `Map` as a vector map                                                                                                                                                                                                           | `script-src`                                          | `'wasm-unsafe-eval'`                                                                                                           |
| `StaticMap`                                                                                                                                                                                                                     | `img-src`                                             | `https://maps.googleapis.com`                                                                                                  |
| `TileLayer`, `WMSTileLayer`, `ImageOverlay`                                                                                                                                                                                     | `img-src`                                             | The hosts of `url`, `errorTileUrl` and `errorOverlayUrl`                                                                       |
| `VideoOverlay`                                                                                                                                                                                                                  | `media-src`                                           | The host of `url`                                                                                                              |
| `MapContainer`, `Marker`                                                                                                                                                                                                        | `img-src`                                             | `data:` for the pins, and the hosts of your own images                                                                         |
| `ReCAPTCHA`, `GoogleReCaptchaProvider`                                                                                                                                                                                          | `script-src`                                          | `https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/`                                                         |
| `ReCAPTCHA`, `GoogleReCaptchaProvider`                                                                                                                                                                                          | `frame-src`                                           | `https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/`                                                    |
| `ReCAPTCHA`, `GoogleReCaptchaProvider`                                                                                                                                                                                          | `connect-src`                                         | `https://www.google.com/recaptcha/`                                                                                            |
| `HCaptcha`, `HCaptchaProvider`                                                                                                                                                                                                  | `script-src`, `frame-src`, `style-src`, `connect-src` | `https://hcaptcha.com https://*.hcaptcha.com`                                                                                  |
| `InlineWidget`, `PopupButton`, `PopupWidget`, `PopupModal` of Calendly                                                                                                                                                          | `frame-src`                                           | `https://calendly.com`                                                                                                         |
| `Widget`, `PopupButton`, `SliderButton`, `Popover`, `Sidetab` of Typeform                                                                                                                                                       | `frame-src`                                           | `https://form.typeform.com`, with `region="eu"` `https://form.typeform.eu`. With `domain` or a whole address as `id`, its host |
| `Popover`, `Sidetab` with an image as `customIcon`                                                                                                                                                                              | `img-src`                                             | The host of the image, when it is another one                                                                                  |
| `Turnstile`                                                                                                                                                                                                                     | `script-src`, `frame-src`                             | `https://challenges.cloudflare.com`                                                                                            |
| `GoogleLogin`, `useGoogleOneTapLogin`, `useGoogleLogin`                                                                                                                                                                         | `script-src`                                          | `https://accounts.google.com/gsi/client`                                                                                       |
| `GoogleLogin`, `useGoogleOneTapLogin`                                                                                                                                                                                           | `frame-src`, `connect-src`                            | `https://accounts.google.com/gsi/`                                                                                             |
| `GoogleLogin`, `useGoogleOneTapLogin`                                                                                                                                                                                           | `style-src`                                           | `'unsafe-inline' https://accounts.google.com/gsi/style`                                                                        |
| `GoogleLogin`                                                                                                                                                                                                                   | `img-src`                                             | `data:`                                                                                                                        |
| `PayPalProvider`                                                                                                                                                                                                                | `script-src`, `connect-src`, `frame-src`              | `https://www.paypal.com`                                                                                                       |
| `PayPalProvider` with `environment="sandbox"`                                                                                                                                                                                   | `script-src`, `connect-src`, `frame-src`              | `https://www.sandbox.paypal.com https://www.paypal.com`                                                                        |
| PayPal Credit buttons                                                                                                                                                                                                           | `img-src`                                             | `https://www.paypalobjects.com`                                                                                                |
| `PayPalButtons`                                                                                                                                                                                                                 | `script-src`, `connect-src`, `frame-src`              | `https://www.paypal.com`, and `https://www.sandbox.paypal.com` for tests                                                       |
| `PayPalButtons`                                                                                                                                                                                                                 | `img-src`                                             | `https://www.paypalobjects.com data:`                                                                                          |
| `PayPalButtons`                                                                                                                                                                                                                 | `style-src`                                           | `'unsafe-inline'`, or the nonce that you pass as `dataCspNonce`                                                                |
| `Elements`, `CheckoutElementsProvider` and `EmbeddedCheckoutProvider` of Stripe                                                                                                                                                 | `script-src`, `frame-src`                             | `https://js.stripe.com https://*.js.stripe.com`                                                                                |
| `Elements`, `CheckoutElementsProvider` and `EmbeddedCheckoutProvider` of Stripe                                                                                                                                                 | `frame-src`, `connect-src`                            | `https://hooks.stripe.com` for `frame-src`, `https://api.stripe.com` for `connect-src`                                         |
| `Elements`, `CheckoutElementsProvider` and `EmbeddedCheckoutProvider` of Stripe with Link                                                                                                                                       | `frame-src`, `connect-src`, `img-src`                 | `https://link.com https://*.link.com`                                                                                          |
| `Cal`, `getCalApi`                                                                                                                                                                                                              | `script-src`, `frame-src`                             | `https://app.cal.com`                                                                                                          |
| `Cal`, `getCalApi`                                                                                                                                                                                                              | `style-src`                                           | `'unsafe-inline'`                                                                                                              |
| `YouTubeEmbed`, `VimeoEmbed`, `GoogleMapsEmbed`, `PopupWidget` with colors, `Widget` and `InstagramEmbed` with `width` or `height`, PayPal card fields with `containerStyles`, all components to which you pass `style` as text | `style-src-attr`                                      | `'unsafe-inline'`                                                                                                              |

The surveys of PostHog add their styles inline. With a nonce in `style-src`, pass it on in the `options` of `PostHogProvider`: `prepare_external_dependency_stylesheet: (style) => { style.nonce = nonce; return style; }`. With a proxy of your own for PostHog, allow its host in place of `*.posthog.com`. The same holds for Mixpanel and `*.mixpanel.com`.

With [`createProxy`](#analytics-through-your-own-domain), Plausible, Umami, PostHog, Mixpanel and Matomo need `'self'` in place of their hosts. The tags of Google need it beside their hosts, also in `img-src`.

Version 5 of the SDK of PayPal adds an inline script to the page. Pass your nonce as `dataCspNonce` in the `options`, so that the browser does not block it.

A map is a vector map with `renderingType="VECTOR"`, or when its map ID says so. Without `'wasm-unsafe-eval'` it has no labels, such as the names of places, also when you use `'strict-dynamic'`. The [guide of Google](https://developers.google.com/maps/documentation/javascript/content-security-policy) lists `'unsafe-eval'` for `Map`, which allows more than the map uses. When `style-src` has a nonce, Google takes it from the first `<style>` or stylesheet link of the page that has one, so add `<style nonce="…"></style>` if there is none. Also allow `'unsafe-inline'` in `style-src-attr`, or set the height of the map with a class: the browser ignores the `style` prop otherwise.

The button of `GoogleLogin` takes its nonce from the first `<script>` that has one. When `style-src` has a nonce, it has to be the same, and `style-src-attr` needs `'unsafe-inline'`. Without it the button works, but it shows no logo and ignores `width`.

For `Adsense`, Google supports only a [strict policy](https://support.google.com/adsense/answer/16283098), with a nonce and `'strict-dynamic'` in `script-src`. It names no hosts, because they change over time.

If you set `gtmScriptUrl`, `gaScriptUrl` or `scriptUrl`, allow the host of that URL. With another `src` for Plausible or Umami, allow its host in `script-src` and `connect-src`, or in `connect-src` that of `endpoint` or `hostUrl`. With another `url` for Fathom, allow its host in place of `cdn.usefathom.com`. With a Cal.com of your own, allow the host of `embedJsUrl` in `script-src` and that of `calOrigin` in `frame-src`. With a Google Maps key of your own in the `AddressElement` of Stripe, allow `https://maps.googleapis.com` in `script-src` and `connect-src`. With `useRecaptchaNet`, allow `www.recaptcha.net` in place of `www.google.com`. TikTok can use more hosts, depending on the region and the settings of the pixel, so check the console of the browser for blocked requests. A script that you load with `Script` can need more sources, which its service documents. The tags you configure in Google Tag Manager or Google Analytics need [sources of their own](https://developers.google.com/tag-platform/security/guides/csp).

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
| `import Script from 'next/script'` | `import Script from 'svelte-third-parties/script'`, see [Other scripts](#other-scripts)                                                                                                                                  |

These parts work differently:

- The scripts start to download during hydration. The App Router of Next.js preloads them.
- `GoogleTagManager` pushes its `dataLayer` object before the `gtm.js` event, so tags that fire on that event can read it.
- The embeds have no wrapper element with `data-ntpc`. Style them with `style`, or with `class` and global CSS.
- `Script` has no `beforeInteractive`, no `worker`, no `stylesheets` and no inline code. Put a script that has to run before the app in `src/app.html`, a stylesheet in `<svelte:head>`, and inline code in `$effect.pre`.

## Repository

https://github.com/oekazuma/svelte-third-parties
