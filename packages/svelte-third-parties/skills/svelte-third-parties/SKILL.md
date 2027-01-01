---
name: svelte-third-parties
description: Set up svelte-third-parties, Svelte components for third-party services. Use when asked to add Google Analytics, Google Tag Manager, Plausible, Umami, Fathom, Matomo, Microsoft Clarity, Cloudflare Web Analytics, PostHog, Mixpanel, a Meta (Facebook) or TikTok pixel, a YouTube or Vimeo video, an X (Twitter) or Instagram post, Google AdSense ads, Google Maps, address autocomplete, Leaflet, reCAPTCHA, hCaptcha, Turnstile, a Google login (One Tap), PayPal or Stripe payments and subscriptions, a Calendly or Cal.com booking page, a Typeform form or another script to a Svelte or SvelteKit app, to replace hand-written gtag.js, GTM, fbq, ttq or embed snippets, or to port code from Next.js or React that uses `@next/third-parties`, `next/script` or a library for one of these services, such as `next-plausible`, `@posthog/react`, `@vis.gl/react-google-maps`, `react-leaflet`, `react-google-recaptcha`, `@react-oauth/google`, `@paypal/react-paypal-js`, `@stripe/react-stripe-js`, `react-tweet` or `react-social-media-embed`.
---

# svelte-third-parties

| Import from                                     | Exports                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `svelte-third-parties/cal`                      | `Cal`, `getCalApi`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `svelte-third-parties/calendly`                 | `InlineWidget`, `PopupButton`, `PopupWidget`, `PopupModal`, `useCalendlyEventListener`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `svelte-third-parties/clarity`                  | `MicrosoftClarity`, `Clarity`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `svelte-third-parties/cloudflare-web-analytics` | `CloudflareWebAnalytics`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `svelte-third-parties/fathom`                   | `FathomAnalytics`, `trackPageview`, `trackEvent`, `trackGoal`, `setSite`, `blockTrackingForMe`, `enableTrackingForMe`, `isTrackingEnabled`, `load`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `svelte-third-parties/google`                   | `GoogleAnalytics`, `GoogleTagManager`, `YouTubeEmbed`, `GoogleMapsEmbed`, `sendGAEvent`, `sendGTMEvent`, `updateConsent`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `svelte-third-parties/google-adsense`           | `Adsense`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `svelte-third-parties/google-maps`              | `APIProvider`, `Map`, `AdvancedMarker`, `Pin`, `InfoWindow`, `Circle`, `Polygon`, `Polyline`, `Rectangle`, `MapControl`, `MarkerClusterer`, `ControlPosition`, `useMap`, `PlaceAutocomplete`, `useAutocompleteSuggestions`, `useMapsLibrary`, `StaticMap`, `createStaticMapsUrl`                                                                                                                                                                                                                                                                                                                                                             |
| `svelte-third-parties/google-oauth`             | `GoogleOAuthProvider`, `GoogleLogin`, `useGoogleOneTapLogin`, `useGoogleLogin`, `hasGrantedAllScopesGoogle`, `hasGrantedAnyScopeGoogle`, `useGoogleOAuth`, `googleLogout`                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `svelte-third-parties/google-recaptcha`         | `ReCAPTCHA`, `GoogleReCaptchaProvider`, `GoogleReCaptcha`, `useGoogleReCaptcha`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `svelte-third-parties/hcaptcha`                 | `HCaptcha`, `HCaptchaProvider`, `useHCaptcha`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `svelte-third-parties/instagram`                | `InstagramEmbed`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `svelte-third-parties/leaflet`                  | `MapContainer`, `TileLayer`, `WMSTileLayer`, `Marker`, `Popup`, `Tooltip`, `Circle`, `CircleMarker`, `Polyline`, `Polygon`, `Rectangle`, `GeoJSON`, `ImageOverlay`, `VideoOverlay`, `SVGOverlay`, `LayerGroup`, `FeatureGroup`, `LayersControl`, `Pane`, `ZoomControl`, `ScaleControl`, `AttributionControl`, `useMap`, `useMapEvent`, `useMapEvents`                                                                                                                                                                                                                                                                                        |
| `svelte-third-parties/matomo`                   | `MatomoAnalytics`, `MatomoTagManager`, `trackPageView`, `sendEvent`, `push`, `pushTagManager`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `svelte-third-parties/meta`                     | `MetaPixel`, `sendMetaEvent`, `updateMetaConsent`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `svelte-third-parties/mixpanel`                 | `MixpanelProvider`, `mixpanel`, `useMixpanel`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `svelte-third-parties/paypal`                   | `PayPalProvider`, `PayPalOneTimePaymentButton`, `PayLaterOneTimePaymentButton`, `PayPalCreditOneTimePaymentButton`, `PayPalGuestPaymentButton`, `VenmoOneTimePaymentButton`, `PayPalSubscriptionButton`, `PayPalSavePaymentButton`, `PayPalCreditSavePaymentButton`, `VenmoSavePaymentButton`, a `use…Session` function for each of them, `PayPalCardFieldsProvider`, `PayPalCardNumberField`, `PayPalCardExpiryField`, `PayPalCardCvvField`, `PayPalCardNameField`, `usePayPalCardFields`, `usePayPalCardFieldsOneTimePaymentSession`, `usePayPalCardFieldsSavePaymentSession`, `useEligibleMethods`, `usePayPal`, `INSTANCE_LOADING_STATE` |
| `svelte-third-parties/paypal/sdk-v5`            | `PayPalScriptProvider`, `PayPalButtons`, `usePayPalScriptReducer`, `FUNDING`, `DISPATCH_ACTION`, `SCRIPT_LOADING_STATE`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `svelte-third-parties/plausible`                | `PlausibleProvider`, `usePlausible`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `svelte-third-parties/posthog`                  | `PostHogProvider`, `posthog`, `usePostHog`, `useFeatureFlagEnabled`, `useFeatureFlagVariantKey`, `useFeatureFlagPayload`, `useFeatureFlagResult`, `useActiveFeatureFlags`, `PostHogFeature`, `PostHogCaptureOnViewed`, `captureFeatureView`, `captureFeatureInteraction`                                                                                                                                                                                                                                                                                                                                                                     |
| `svelte-third-parties/proxy`                    | `createProxy`, for `src/hooks.server`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `svelte-third-parties/script`                   | `Script`, as the default export                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `svelte-third-parties/stripe`                   | `Elements`, `PaymentElement`, `ExpressCheckoutElement`, `AddressElement`, `LinkAuthenticationElement`, `ContactDetailsElement`, `CardElement`, `CardNumberElement`, `CardExpiryElement`, `CardCvcElement`, `IbanElement`, `PaymentMethodMessagingElement`, `useStripe`, `useElements`, `EmbeddedCheckoutProvider`, `EmbeddedCheckout`                                                                                                                                                                                                                                                                                                        |
| `svelte-third-parties/stripe/checkout`          | `CheckoutElementsProvider`, `useCheckoutElements`, `PaymentElement`, `ExpressCheckoutElement`, `ContactDetailsElement`, `BillingAddressElement`, `ShippingAddressElement`, `CurrencySelectorElement`, `TaxIdElement`                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `svelte-third-parties/tiktok`                   | `TikTokPixel`, `sendTikTokEvent`, `updateTikTokConsent`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `svelte-third-parties/turnstile`                | `Turnstile`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `svelte-third-parties/typeform`                 | `Widget`, `PopupButton`, `SliderButton`, `Popover`, `Sidetab`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `svelte-third-parties/umami`                    | `UmamiAnalytics`, `umami`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `svelte-third-parties/vimeo`                    | `VimeoEmbed`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `svelte-third-parties/x`                        | `Tweet`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

The README of the package (`node_modules/svelte-third-parties/README.md`) lists every prop. Read the section of each component you use.

## 1. Look at the project

- `package.json`: the package needs Svelte 5 and Vite. On Svelte 4, stop and tell the user. SvelteKit (`@sveltejs/kit`) is optional.
- What is already there. Search the source, `src/app.html` and `index.html` included, for `googletagmanager.com`, `gtag(`, `dataLayer`, `connect.facebook.net`, `fbq(`, `analytics.tiktok.com`, `ttq.`, `plausible`, `umami`, `clarity.ms`, `@microsoft/clarity`, `usefathom.com`, `fathom-client`, `matomo`, `_paq`, `_mtm`, `piwik`, `cloudflareinsights.com`, `posthog`, `mixpanel`, `mxpnl.com`, `adsbygoogle`, `youtube.com/embed`, `youtube-nocookie.com`, `player.vimeo.com`, `platform.twitter.com`, `twitter-tweet`, `instagram.com/embed.js`, `instagram-media`, `google.com/maps/embed`, `maps.googleapis.com/maps/api/js`, `leaflet`, `google.com/recaptcha`, `grecaptcha`, `hcaptcha.com`, `h-captcha`, `challenges.cloudflare.com/turnstile`, `cf-turnstile`, `accounts.google.com/gsi/client`, `g_id_onload`, `google.accounts.id`, `paypal.com/sdk/js`, `paypal.com/web-sdk`, `paypal.Buttons`, `js.stripe.com`, `calendly.com`, `cal.com`, `data-cal-link`, `typeform.com`, `data-tf-`, `@ctrl/react-adsense`, `react-adsense`, `@vis.gl/react-google-maps`, `react-google-autocomplete`, `use-places-autocomplete`, `react-google-recaptcha`, `react-google-recaptcha-v3`, `@hcaptcha/react-hcaptcha`, `@marsidev/react-turnstile`, `@react-oauth/google`, `@paypal/react-paypal-js`, `@stripe/stripe-js`, `@stripe/react-stripe-js`, `svelte-stripe`, `react-calendly`, `@calcom/embed-react`, `@typeform/embed`, `@typeform/embed-react`, `react-tweet`, `react-social-media-embed`, `@next/third-parties` and `next/script`. Reuse the IDs and keys you find.

Set up only what the user asked for. If they did not say, ask which of the services they need. Never make up an ID or a key: ask for one you cannot find. Measurement IDs, container IDs, pixel IDs, the script URL of Plausible, the website ID of Umami, the site ID of Fathom, the address and the site ID of Matomo, the project ID of Clarity, the token of Cloudflare Web Analytics, the project token of PostHog (`phc_…`, never a key with `phx_`), that of Mixpanel (never its API secret), the publisher ID of AdSense, Maps API keys, the client IDs of Google and PayPal, the publishable key of Stripe (`pk_…`) and the site keys of reCAPTCHA, hCaptcha and Turnstile are all visible to visitors, so they are not secrets. Write them inline, unless the project, or the app you port, keeps them in environment variables:

| App                      | Public environment variable                                                                    |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| SvelteKit 3              | Declare it in `src/env.ts` with `public: true`, then import it from `$app/env/public`          |
| SvelteKit 2              | Name it `PUBLIC_…`, then import it from `$env/static/public`, or from the `$env` module in use |
| Svelte without SvelteKit | Name it `VITE_…`, then read `import.meta.env.VITE_…`                                           |

A value that is only in an example file such as `.env.example` may be a placeholder, so ask for the real one.

Install `svelte-third-parties` with the package manager of the lockfile, unless it is already installed. `dependencies` and `devDependencies` both work, so follow the project. When pnpm then lists the skills of the package as awaiting approval, leave `pnpm approve` to the user.

## 2. Google Analytics or Google Tag Manager

Render the component once, in the root layout: `src/routes/+layout.svelte` in SvelteKit, `App.svelte` in a plain Svelte app. Keep what the file already has. When there is no root layout, create it:

```svelte
<script>
  import { GoogleAnalytics } from 'svelte-third-parties/google';

  let { children } = $props();
</script>

<GoogleAnalytics gaId="G-XYZ" />

{@render children()}
```

`<GoogleTagManager gtmId="GTM-XYZ" />` goes in the same place.

- Remove the hand-written snippet that the component replaces, its `<noscript>` iframe included, or every page view is counted twice. Carry over what it configures: the third argument of `gtag('config', …)` becomes the `config` prop, `gtag('consent', 'default', …)` the `defaultConsent` prop, `gtag('consent', 'update', …)` a call of `updateConsent(…)`, `gtag('set', …)` a call in the `onBeforeStart` prop, and a script from another host the `gaScriptUrl` or `gtmScriptUrl` prop. When the snippet waits for a timeout, for `requestIdleCallback` or for an interaction, set `trigger` to `"idle"` or `"interaction"`. When a consent banner from another service sends these commands itself, leave them to it.
- When the snippet you replace runs on some pages only, render the component in those pages, or in their nested layout, instead of the root layout. A loaded script stays active during client-side navigations, so also set `data-sveltekit-reload` on the links that leave those pages, and tell the user why. Ask before you track pages that were not tracked before.
- If the container in Google Tag Manager already loads Google Analytics, use only `GoogleTagManager`. You cannot see inside the container: when the project already uses both, keep both and ask the user to check that the container does not load Google Analytics too.
- Do not send a `page_view` on navigation, unless the app has to control page views itself. Google Analytics counts client-side navigations by itself through Enhanced Measurement. Remove an `afterNavigate` that does this, and tell the user to check that "Page changes based on browser history events" is selected in Google Analytics.
- The scripts load during hydration, later than a snippet in `<head>`, so visitors who leave before that are not counted. Tell the user when you replace such a snippet.
- The scripts are added on the client. On pages with `export const csr = false` nothing is loaded: tell the user instead of changing `csr`.
- When the app asks for consent, follow the "Consent mode" section of the README: `defaultConsent` for the state before the visitor chooses, `updateConsent` for the choice, and a saved choice sent in `$effect.pre`, before the tag starts. When nothing may load before the visitor agrees, render the component inside `{#if}` with the app's own consent state instead. Do not pick the defaults yourself: ask the user, because they depend on the law that applies to the site.

Send events from code that runs in the browser, such as event handlers, never from `load` or the top level of a component, which also run on the server:

```svelte
<script>
  import { sendGAEvent, sendGTMEvent } from 'svelte-third-parties/google';
</script>

<button onclick={() => sendGAEvent('event', 'sign_up', { method: 'email' })}>Sign up</button>
<button onclick={() => sendGTMEvent({ event: 'sign_up', method: 'email' })}>Sign up</button>
```

`sendGAEvent` takes the arguments of `gtag()`, so `gtag('event', …)` becomes `sendGAEvent('event', …)`. `sendGTMEvent` takes the object of `dataLayer.push()`.

## 3. Meta Pixel and TikTok Pixel

Render `<MetaPixel pixelId="…" />` or `<TikTokPixel pixelId="…" />` in the same place, once for each pixel. What step 2 says about the place, `csr = false`, the later start and where to send events holds here too.

| Hand-written                                                     | Replacement                                                      |
| ---------------------------------------------------------------- | ---------------------------------------------------------------- |
| The base code, with its `<noscript>` image                       | The component                                                    |
| `fbq('init', ID, { em: … })`                                     | The `pixelId` and `userData` props                               |
| `fbq('track', 'PageView')`, `ttq.page()` after the base code     | Nothing, the component sends it                                  |
| `fbq('track', …)`, `fbq('trackCustom', …)`                       | `sendMetaEvent('track', …)`, `sendMetaEvent('trackCustom', …)`   |
| `ttq.track(…)`, `ttq.identify(…)`                                | `sendTikTokEvent('track', …)`, `sendTikTokEvent('identify', …)`  |
| Other `fbq` or `ttq` calls before `init` or `page`               | The `onBeforeStart` prop                                         |
| Another URL of `events.js` in the TikTok base code               | The `scriptUrl` prop                                             |
| `fbq('consent', 'revoke')`, `ttq.holdConsent()` in the base code | `defaultConsent="denied"`                                        |
| `fbq('consent', 'grant')`, `ttq.grantConsent()`                  | `updateMetaConsent('granted')`, `updateTikTokConsent('granted')` |

- Remove an `afterNavigate` that sends `PageView` to Meta, because its script counts client-side navigations by itself. Keep one that calls `ttq.page()`, as `sendTikTokEvent('page')`: whether TikTok counts navigations by itself depends on the pixel. Do not add one that was not there.
- If the container in Google Tag Manager already loads the pixel, do not add the component.
- When the app asks for consent, follow the "Consent for the pixels" section of the README, and ask the user for the default as in step 2. With denied consent the scripts still load and can set cookies, so use `{#if}` when nothing may be stored before the visitor agrees.

### Plausible, Umami, Fathom, Matomo, Clarity, Cloudflare Web Analytics, PostHog and Mixpanel

Render `<PlausibleProvider src="https://plausible.io/js/pa-….js" />`, `<UmamiAnalytics websiteId="…" />`, `<FathomAnalytics siteId="…" />`, `<MatomoAnalytics url="…" siteId="…" />`, `<MicrosoftClarity projectId="…" />` or `<CloudflareWebAnalytics token="…" />` in the same place. What step 2 says about the place, `csr = false` and where to send events holds here too.

| Hand-written                                                                                   | Replacement                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The `<script>` of Plausible with its inline code, also the line that sets `window.plausible.q` | `PlausibleProvider`, with the argument of `plausible.init(…)` as `init`                                                                                                                                                                                                                                                                                       |
| The older script of Plausible with `data-domain`                                               | `PlausibleProvider` with the same `src` and `scriptProps={{ 'data-domain': '…' }}`, and its other attributes there too                                                                                                                                                                                                                                        |
| `window.plausible('Name', …)`                                                                  | `plausible('Name', …)`, from `const plausible = usePlausible()`                                                                                                                                                                                                                                                                                               |
| The `<script>` of Umami                                                                        | `UmamiAnalytics`. Its `data-*` attributes become props in camel case, and `data-before-send="name"` the function itself as `beforeSend`. Pass `src` when it is not `https://cloud.umami.is/script.js`                                                                                                                                                         |
| `window.umami.track(…)`, `window.umami.identify(…)`                                            | `umami.track(…)`, `umami.identify(…)`, with `umami` from `svelte-third-parties/umami`                                                                                                                                                                                                                                                                         |
| The `<script>` of Fathom, `window.fathom.trackEvent(…)`                                        | `FathomAnalytics` and `trackEvent(…)`. `data-site` becomes `siteId`, `data-honor-dnt` `honorDNT`, `data-included-domains` and `data-excluded-domains` arrays, `data-auto` and `data-canonical` `auto` and `canonical`                                                                                                                                         |
| The inline code of Matomo with `_paq`                                                          | `MatomoAnalytics`. `setTrackerUrl` and `setSiteId` become `url` and `siteId`, and `trackPageView` and `enableLinkTracking` go. The other commands that came before `trackPageView` go into `onInitialization`, as `push([…])`. `_paq.push(['trackEvent', …])` elsewhere becomes `sendEvent({ category, action, name, value })`, any other command `push([…])` |
| The inline code of Matomo with `_mtm`                                                          | `<MatomoTagManager containerUrl="…" />` with the address of the container, without `MatomoAnalytics`. `_mtm.push({ … })` becomes `pushTagManager({ … })`                                                                                                                                                                                                      |
| The inline code of Clarity, `window.clarity('event', …)`                                       | `MicrosoftClarity`, `Clarity.event(…)`. `'set'` becomes `Clarity.setTag(…)`, `'consentv2'` `Clarity.consentV2(…)`. From `@microsoft/clarity`, the default import becomes `import { Clarity }`                                                                                                                                                                 |
| The `<script>` of Cloudflare with `data-cf-beacon`                                             | `CloudflareWebAnalytics`, with its `token` and `spa`. A site that is proxied through Cloudflare, or on Cloudflare Pages, needs no component: tell the user to turn Web Analytics on in the dashboard                                                                                                                                                          |
| `posthog.init(…)`, `import posthog from 'posthog-js'`                                          | `<PostHogProvider apiKey="phc_…" options={…}>` around the pages in the root layout, `import { posthog } from 'svelte-third-parties/posthog'`. Keep `posthog-js` (1.336.0 or newer) installed. When pnpm stops at the build script of `core-js`, `pnpm approve-builds '!core-js'` refuses it, which does no harm                                               |
| `mixpanel.init(…)`, `import mixpanel from 'mixpanel-browser'`                                  | `<MixpanelProvider token="…" config={…}>` around the pages in the root layout, `import { mixpanel } from 'svelte-third-parties/mixpanel'` in every file that uses it: the functions of the former import throw. Keep `mixpanel-browser` installed, in version 2.85.0 or newer                                                                                 |

- Leave `data-umami-event` attributes and `plausible-event-…` classes as they are. Remove an `afterNavigate` that sends a page view to Plausible or Umami, because both count client-side navigations by themselves. Keep it when the snippet turns that off (`autoCapturePageviews: false`, `data-auto-track="false"`, `script.manual.js`). Keep `@plausible-analytics/tracker` when the project uses it. From `next-plausible`: `enabled` is `true` by default here. Without `enabled` the old app tracked only its production deployment, so pass a condition that does the same, and tell the user. `withPlausibleProxy` becomes `createProxy`.
- Fathom needs one in SvelteKit: `afterNavigate(({ type }) => { if (type !== 'enter') trackPageview(); })` in the root layout, in place of `data-spa`, which counts the former page when the pages have a `<link rel="canonical">`. With `auto={false}`, leave out the condition on `type`, or the first page is not counted. Without SvelteKit, call `trackPageview()` where the router reports a new page, or keep `data-spa` as the prop `spa`.
- Matomo needs one too: `afterNavigate(({ type }) => { if (type !== 'enter') trackPageView(); })`, in place of code that sends `setCustomUrl`, `setDocumentTitle` and `trackPageView` after a navigation. With `MatomoTagManager` push `{ event: 'navigation' }` there, and tell the user what to change in the container, see the section "Matomo Tag Manager" of the README. For consent read "Consent for Matomo" there. Never pass a command to `push` whose name you have not checked: an unknown one stops the tracking.
- Clarity forgets `Clarity.setTag(…)` and `Clarity.identify(…)` at each navigation, so call them in `afterNavigate`, or after each change of the page in the router of the app. For consent follow the section "Consent for Clarity" of the README, and ask the user for the default as in step 2.
- PostHog reports the former title when it counts navigations by itself, so set `capture_pageview: false` and `capture_pageleave: true` in SvelteKit, and send `posthog.capture('$pageview')` in `afterNavigate`. Set no `trigger` when the user measures campaigns: with it the campaign in the address of the first page can get lost. The flag functions return an object: read `.current`. For consent, flags in the HTML of the server, a proxy and `@posthog/react`, read the section "PostHog" of the README.
- Mixpanel reports the former title too, so replace `track_pageview` in its settings with `mixpanel.track_pageview()` in `afterNavigate`, and `autocapture: true` with `autocapture: { pageview: false }`, or each page counts twice. What holds for `trigger` and campaigns with PostHog holds here too. For consent (`consent_mode: 'require_consent'`), flags and the EU, read the section "Mixpanel" of the README. Through the domain of the site it needs `api_routes` too, as that section shows.
- When the old app sends Plausible, Umami, PostHog, Mixpanel or the tags of Google through its own domain (`withPlausibleProxy`, `rewrites` in `next.config`, a route handler, a Google tag gateway), or the user asks for that: in SvelteKit with a server, `export const handle = createProxy({ … })` from `svelte-third-parties/proxy`, in `sequence(…)` before a hook that is there already, and its paths in the components. Read the section "Analytics through your own domain" of the README, and tell the user about `ORIGIN` and `ADDRESS_HEADER` with the Node adapter. For Google Analytics, `google: { path: '/lighthouse', id: 'G-…' }` goes with `gaScriptUrl="/lighthouse/"`. For Tag Manager, `id` is the container's, `GTM-…`, and goes with `gtmScriptUrl="/lighthouse/"` and no `gtmId`. Tell the user that lists such as EasyPrivacy still stop most reports of Google Analytics. Keep a proxy that works.

## 4. YouTube, Vimeo, X, Instagram and maps

| Existing iframe                                                      | Component                                                     |
| -------------------------------------------------------------------- | ------------------------------------------------------------- |
| `https://www.youtube.com/embed/ID?start=10&rel=0`                    | `<YouTubeEmbed videoid="ID" params="start=10&rel=0" />`       |
| `https://player.vimeo.com/video/ID?h=HASH&loop=1`                    | `<VimeoEmbed videoid="ID" params="h=HASH&loop=1" />`          |
| `<blockquote class="twitter-tweet">` with a link to `…/status/ID`    | `<Tweet id="ID" />`                                           |
| `<blockquote class="instagram-media">` with `data-instgrm-permalink` | `<InstagramEmbed url="…" />`                                  |
| `https://www.google.com/maps/embed/v1/MODE?key=KEY&q=…`              | `<GoogleMapsEmbed apiKey="KEY" mode="MODE" q="…" />`          |
| `https://www.google.com/maps/embed?pb=…`                             | Leave it. It works without an API key and has no counterpart. |

- Decode the values of a URL before you pass them as props: `q=Eiffel+Tower` becomes `q="Eiffel Tower"`. In `directions` mode the travel mode, `mode` in the URL, is the `travelMode` prop.
- Carry over `width`, `height`, `title`, `class` and `style`. A `YouTubeEmbed` without sizes fills its container up to 720px in 16:9. For `YouTubeEmbed`, pass the title as `title`, which is shown over the poster, and as `playlabel`, which names the play button.
- Some defaults differ from a plain iframe. `GoogleMapsEmbed` has no border and allows fullscreen: pass `style` or `allowfullscreen={false}` to change that. `YouTubeEmbed` allows fullscreen and plays from `youtube-nocookie.com`. Code that uses `YT.Player` needs the `events` prop for its event handlers, and the `js-api` prop with `getYTPlayer()` to control the video, see the README.
- `VimeoEmbed` fills its container in 16:9 and adds `dnt=1`, which also stops the views from being counted in Vimeo's analytics. When the iframe you replace has no `dnt=1`, ask the user whether they need those numbers, and set `dnt=0` in `params` if they do. Pass the title as `title` and in `playlabel`, for example `playlabel="Play: Our product"`. Code that uses `Vimeo.Player` needs the `events` prop or `getPlayer()`, see the README. Leave an iframe with `background=1`: it plays by itself, without a click.
- Write the `data-` attributes of the blockquote as props of `Tweet`, without `data-`: `data-theme="dark"` becomes `theme="dark"`, `data-width="325"` becomes `width={325}` and `data-dnt="true"` becomes `dnt`. `conversation`, `cards`, `align` and `lang` work like `theme`. Remove the script `widgets.js` with the last blockquote, but keep it while the project has timelines or buttons of X, such as `twitter-timeline`, `twitter-share-button` and `twitter-follow-button`. They need it, and `Tweet` uses the same script. On pages with `export const csr = false` the component shows only a link: leave the blockquote and its script there, and tell the user. When the words of the post matter for the page, keep them in `fallback`, without the class `twitter-tweet`.
- For `InstagramEmbed` take the `url` from `data-instgrm-permalink`, without what follows the `?`. `data-instgrm-captioned` becomes `captioned`. Leave out the inline styles that come with the code of Instagram, and pass what the page has changed in them, such as a smaller `max-width`, as `style`. Remove the script `embed.js` with the last blockquote. The post is up to 540px wide: pass `width="100%"` when the blockquote was wider. On pages with `export const csr = false` the component shows only a link: leave the blockquote and its script there, and tell the user. When the words of the post matter for the page, keep them in `fallback`. From `react-social-media-embed` only `InstagramEmbed` has a counterpart with the same name: see the README for the props that differ.
- A playlist or a channel (`embed/videoseries`, `embed/live_stream`) has no video ID, so leave its iframe.

For a map with markers, info windows or code of its own, use `svelte-third-parties/google-maps`. `GoogleMapsEmbed` is enough for a map that only shows a place, a route or a search.

```svelte
<script>
  import { APIProvider, AdvancedMarker, InfoWindow, Map } from 'svelte-third-parties/google-maps';

  const station = { lat: 35.681, lng: 139.767 };
  let marker = $state.raw();
  let open = $state(false);
</script>

<APIProvider apiKey="KEY">
  <Map defaultCenter={station} defaultZoom={14} mapId="MAP_ID" style="height: 400px">
    <AdvancedMarker position={station} title="Tokyo Station" onClick={() => (open = true)} bind:marker />
    {#if open}
      <InfoWindow anchor={marker} onClose={() => (open = false)}>Tokyo Station</InfoWindow>
    {/if}
  </Map>
</APIProvider>
```

- Ask the user for the map ID, which `AdvancedMarker` needs. `DEMO_MAP_ID` is for development only, so tell the user when you leave it in. The Maps JavaScript API has to be enabled for the key.
- Import `Map as GoogleMap` when the same component also uses the `Map` of JavaScript.
- Remove the script tag or the loader that the project used for the API. A page can load it only once, with one key and one language.
- The map needs a height. It loads when it comes near the viewport: set `loading="eager"` when it is above the fold.
- `InfoWindow` goes next to the marker, not inside of it. Change the state of the page in `onClose`, or the window cannot open again.
- Put buttons, links and fields in an `InfoWindow`. In a marker with an `onClick` they do not work with the keyboard.
- `Circle`, `Polygon`, `Polyline` and `Rectangle` take the options of Google as props. A handler for changes, such as `onPathsChanged` or `onCenterChanged`, lets the visitor drag or edit the shape. When the page needs the handler but the visitor should not change the shape, also set `draggable={false}` and `editable={false}`.
- An element that the project pushes to `map.controls` becomes the content of `<MapControl position={ControlPosition.TOP_RIGHT}>`.
- `google.maps.Marker` becomes `AdvancedMarker`.
- Code that uses `@googlemaps/markerclusterer` becomes `<MarkerClusterer>` around the markers. `algorithmOptions`, `renderer` and `onClusterClick` stay the same, and a `cluster` snippet replaces a renderer that only builds HTML. Remove the package from the project when nothing else uses it. When the code passes an `algorithm`, keep it in `$effect` with `useMap().current` instead.
- Layers and other parts of the API have no component: use them in `$effect` with `useMap().current`, and undo them in its cleanup.
- `useMapsLibrary('geometry').current` gives a library of the API, also on a page without a map.
- An `<img>` from `https://maps.googleapis.com/maps/api/staticmap` becomes `<StaticMap url={createStaticMapsUrl({ apiKey, width, height, … })} alt="…" />`, outside of `APIProvider`. When its URL has a `signature`, keep the code that builds and signs it on the server, and pass that URL as `url`.

For a field that completes addresses, use `PlaceAutocomplete` inside of `APIProvider`. It needs no map.

```svelte
<APIProvider apiKey="KEY">
  <label for="address">Address</label>
  <PlaceAutocomplete
    id="address"
    name="address"
    includedRegionCodes={['jp']}
    fields={['formattedAddress', 'location']}
    onPlaceSelect={(place) => (selected = place)}
    bind:value={address}
  />
</APIProvider>
```

- Tell the user to enable the Places API (New) for the key, besides the Maps JavaScript API. `google.maps.places.Autocomplete`, `react-google-autocomplete` and `use-places-autocomplete` use the older Places API.
- Name in `fields` only what the project uses, because Google charges for them. The names are those of the new API: `formatted_address` becomes `formattedAddress`, `geometry.location` becomes `location`, `name` becomes `displayName` and `address_components` becomes `addressComponents`, whose entries have `longText` and `shortText`.
- `componentRestrictions.country` becomes `includedRegionCodes`, and `types` becomes `includedPrimaryTypes`, with other names for some types.
- `react-google-autocomplete` has defaults that `PlaceAutocomplete` does not have. Without `types` it looks only for cities: pass `includedPrimaryTypes={['(cities)']}`. Without `fields` it loads `address_components`, `geometry.location`, `place_id` and `formatted_address`: name in `fields` those that the project reads. `place_id` is `place.id`, which is always there.
- `required` has no effect, and a form also sends text without a chosen place. Keep or add a check on the server.
- Only when the project has a field and a list of its own that must stay, use `useAutocompleteSuggestions(() => text, () => options)` in a component inside of `APIProvider`. It returns `suggestions`, `isLoading`, `error` and `fetchPlace(suggestion, fields)`. Remove the debounce and the session tokens of the project, which the function has too. Without a Google map on the page, the logo of Google has to be next to the suggestions: tell the user when it is missing.

For a map with the tiles of OpenStreetMap or another provider, or for code that uses `leaflet` or `react-leaflet`, use `svelte-third-parties/leaflet`. Install `leaflet` 1.9 too, and `@types/leaflet` in a project with TypeScript.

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

- Keep the tiles and the `attribution` of the project. When there are none, take those of OpenStreetMap, and tell the user about its [usage policy](https://operations.osmfoundation.org/policies/tiles/): a site with many visitors needs another provider.
- Write the `url` in the script. In the markup `{z}` is an expression, and the page fails.
- Do not import Leaflet at the top of a component: `import L from 'leaflet'` gives an error 500 on a page that is rendered on the server. Pass the options of an icon as an object, as in `icon={{ iconUrl, iconSize, iconAnchor }}`, HTML as a snippet named `icon`, and `crs="Simple"` as text. For what has no component, such as plugins and controls of your own, import Leaflet in `onMount` of a component inside of `MapContainer` and add the layer to `useMap()`. When the page needs `L` everywhere, set `export const ssr = false;` in its `+page.js` and tell the user.
- Remove the import of `leaflet/dist/leaflet.css` and the code that repairs `L.Icon.Default`, unless other maps of the project still need them. The component brings both.
- The map needs a height. It loads when it comes near the viewport: set `loading="eager"` when it is above the fold.
- `Popup` and `Tooltip` go inside of the `Marker`, the shape or the image. Put buttons, links and fields in the `Popup`.
- Shapes, `GeoJSON`, overlays, groups and `LayersControl` have the props of `react-leaflet`. `LayersControl.BaseLayer` and `LayersControl.Overlay` hold one layer each: put several into a `LayerGroup`. Their `name` is HTML, so escape text that comes from users.
- `GeoJSON` follows `data` and `style`. Drop a `key` that only draws it again, and keep the data in `$state.raw()`.
- `center`, `zoom` and `bounds` move the map each time they change, unlike in `react-leaflet`. Pass constants when the code relies on the old behavior.

## 5. Google reCAPTCHA, hCaptcha and Cloudflare Turnstile

`ReCAPTCHA` from `svelte-third-parties/google-recaptcha` shows the checkbox. With `size="invisible"` it shows none, and `executeAsync()` gives the token. For a key that gives a score (reCAPTCHA v3), put `GoogleReCaptchaProvider` into the root layout and call `executeRecaptcha(action)` from `useGoogleReCaptcha()` when the form is sent. Read the "Google reCAPTCHA" section of the README, which has the examples for a SvelteKit form, and the code for the server.

- The type of the key decides which component works. A key for the checkbox does not work with `size="invisible"`, which needs a key of the invisible type. `api.js?render=` with a key, or `grecaptcha.execute` with a key and an action, means a score. Ask when the project does not show it.
- Set `enterprise`, or `useEnterprise` of the provider, when the project loads `enterprise.js` or when the key was created in Google Cloud. Otherwise leave it out, and ask when you cannot tell.
- On pages with `export const csr = false` none of these components shows a widget or gives a token. Leave the existing widget and its script there, and tell the user.
- The server has to check the token, or the widget protects nothing. Keep the check that the project has. For a score, it has to compare the action and the score too: a valid token alone says nothing about the visitor. When there is none, add it to the form action, and the names of its variables to the example file of the project. The secret key and the API key are secrets: read them from a private environment variable (`$app/env/private` in SvelteKit 3, `$env/static/private` in SvelteKit 2), never write them into the code, and ask the user to set them instead of sending them to you. Without a server, tell the user that reCAPTCHA cannot work.
- A token works once. Call `reset()` after the server has answered. A form that calls `executeAsync()` for each submission does not need it, because the call clears the old token before it asks for a new one. Until then `getValue()` returns the old one.
- Do not disable the button while `executeAsync()` waits, because Google does not tell when the visitor closes the challenge.
- `window.recaptchaOptions` becomes the props `enterprise`, `useRecaptchaNet` and `nonce`. The sections "Migrating from `react-google-recaptcha`" and "Migrating from `react-google-recaptcha-v3`" of the README list the rest. Remove the script tag that the component replaces.

`HCaptcha` from `svelte-third-parties/hcaptcha` works in the same way for hCaptcha: a checkbox, or with `size="invisible"` a call of `execute({ async: true })`. Read the "hCaptcha" section of the README. The token goes to the server as `h-captcha-response`, and what is said above about the check on the server, the secret key and using a token once holds here too, with `resetCaptcha()` in place of `reset()`.

- Set `reCaptchaCompat={true}` only when the server reads `g-recaptcha-response`, or other code of the project uses hCaptcha through `window.grecaptcha`, and that has to stay as it is. Search for both. reCAPTCHA then stops working on the same page.
- hCaptcha does not accept the user's own key on `localhost`. The README has the test keys. When the project uses them, tell the user to replace both before the release.
- With `size="invisible"` hCaptcha asks for a notice on the page, with links to its privacy policy and its terms. Offer to add it.
- Do not change a form from one service to the other unless the user asks for it.
- The section "Migrating from `@hcaptcha/react-hcaptcha`" of the README lists what changes. Remove the script tag that the component replaces.

`Turnstile` from `svelte-third-parties/turnstile` works in the same way for Cloudflare Turnstile. Read the "Cloudflare Turnstile" section of the README. The token goes to the server as `cf-turnstile-response`, and what is said above about the check on the server, the secret key and using a token once holds here too.

- Replace an element with the class `cf-turnstile` and a call of `turnstile.render` with the component. Its `data-` attributes become `options` in camel case, apart from `data-sitekey`, which becomes `siteKey`, and the callbacks.
- A site key works only on the host names that the user has allowed at Cloudflare. For development the README has test keys. When the project uses them, tell the user to replace both before the release.
- The section "Migrating from `@marsidev/react-turnstile`" of the README lists what changes. Remove the script tag that the component replaces.

## 6. Google sign-in

`GoogleLogin` from `svelte-third-parties/google-oauth` shows the button of Google, and `useGoogleOneTapLogin` shows One Tap. `useGoogleLogin` asks for access to the data of the visitor. All need a `GoogleOAuthProvider` around them. Read the "Google sign-in" section of the README, which has the example for SvelteKit with the check on the server.

| Hand-written                                                     | Replacement                                                                                         |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `<script src="https://accounts.google.com/gsi/client">`          | Nothing. The components load the script                                                             |
| `google.accounts.id.initialize({ client_id, callback, … })`      | `<GoogleOAuthProvider clientId="…">`, `onSuccess`, and the other settings as props of the same name |
| `google.accounts.id.renderButton(element, { theme, … })`         | `<GoogleLogin theme="…" />`                                                                         |
| `google.accounts.id.prompt()`                                    | `useOneTap` on `GoogleLogin`, or `useGoogleOneTapLogin`                                             |
| `google.accounts.id.disableAutoSelect()`                         | `await googleLogout()`                                                                              |
| Elements with `g_id_onload` and `g_id_signin`                    | The same components, see below                                                                      |
| `google.accounts.oauth2.initTokenClient({ scope, callback, … })` | `const login = useGoogleLogin({ overrideScope: true, scope, onSuccess, … })`                        |
| `google.accounts.oauth2.initCodeClient({ scope, callback, … })`  | The same with `flow: 'auth-code'`                                                                   |
| `client.requestAccessToken({ … })`, `client.requestCode()`       | `login({ … })`, `login()`                                                                           |

- The `data-` attributes of `g_id_onload` and `g_id_signin` become props without `data-`, apart from these: `data-client_id` is `clientId` of the provider, `data-callback` is `onSuccess`, and `data-moment_callback` is `promptMomentNotification`. Pass the functions themselves, not their names. `data-native_login_uri`, `data-native_id_param` and `data-native_password_param` work only in HTML: send the `id` and the `password` of `native_callback` to that address in their place, under the names that it expects.
- `g_id_onload` shows One Tap unless it has `data-auto_prompt="false"`, so set `useOneTap`, or call `useGoogleOneTapLogin` when there is no `g_id_signin`. `data-skip_prompt_cookie` has no prop: turn One Tap off when the page has that cookie.
- With `data-login_uri` and no `data-callback`, Google sends the credential to that address itself. The components do so only with `ux_mode="redirect"`. Without it, send the `credential` in `onSuccess`, as the example in the README does.
- What a page sends itself, a `credential` or a password, comes without the field `g_csrf_token`. When the endpoint compares it, take the comparison out only if the check of the origin in SvelteKit protects the endpoint. It does so unless `csrf` in the configuration turns it off.
- The server has to check the ID token with a library, its audience included, before it starts a session. Never decode it in the browser and trust it. Keep the check that the project has. When there is none, add it to the form action, and use `sub` to find the account.
- When the project uses a library for the whole sign-in, such as Better Auth or Auth.js, keep it. Pass it the credential when it takes an ID token, and tell the user when it does not.
- The client secret is not needed, except on the server for `flow: 'auth-code'`. Do not ask for it. Name the environment variable, and let the user set it.
- The user has to add the origins of the site to the client ID at Google, and `http://localhost` with and without the port. You cannot do that for them.
- With `auto_select`, call `googleLogout()` where the app signs the visitor out.
- With `ux_mode="redirect"`, add `https://accounts.google.com` to `csrf.trustedOrigins` of SvelteKit, and keep or add the comparison of the field `g_csrf_token` with the cookie of that name. The user has to add `login_uri` to the authorized redirect URIs at Google.
- `callback` of `google.accounts.oauth2` gets errors as well. `useGoogleLogin` reports them to `onError`, and `error_callback` is `onNonOAuthError`. Without `overrideScope` it also asks for `openid profile email`. Call `login` directly in the click handler, because browsers block the window otherwise.
- Keep other calls such as `google.accounts.oauth2.revoke`. They work as soon as the script has loaded, which `scriptLoadedSuccessfully` of `useGoogleOAuth()` tells.
- Never sign a visitor in with an `access_token` that the browser sends to the server. When the project does so, tell the user, and use `GoogleLogin` or the `id_token` that the server gets for a code.
- On pages with `export const csr = false` nothing appears. Leave the existing button there, and tell the user.

## 7. PayPal and Stripe

### PayPal

`PayPalOneTimePaymentButton` from `svelte-third-parties/paypal` takes a payment, inside of a `PayPalProvider`. It uses version 6 of the SDK. `PayPalButtons` from `svelte-third-parties/paypal/sdk-v5`, inside of a `PayPalScriptProvider`, is for version 5. Keep the version that the project uses, and take version 6 for a new one. Do not show both on one page. Read the "PayPal" section of the README, which has the example for SvelteKit with the order and the capture on the server.

| Hand-written                                                                                                                                                   | Replacement                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<script src="https://www.paypal.com/web-sdk/v6/core">`                                                                                                        | Nothing. The components load the script                                                                                                                              |
| `paypal.createInstance({ clientId, components, … })`                                                                                                           | `<PayPalProvider clientId="…" environment="…">`, with the other settings as props of the same name                                                                   |
| `createPayPalOneTimePaymentSession({ onApprove, … })` with `session.start({ … }, createOrder())`                                                               | `<PayPalOneTimePaymentButton {createOrder} {onApprove} />`, or `usePayPalOneTimePaymentSession` for a button of your own                                             |
| `createCardFieldsOneTimePaymentSession()` with `createCardFieldsComponent({ type: 'number' })`                                                                 | `<PayPalCardFieldsProvider>` with `<PayPalCardNumberField />` and the other fields, and `submit` of `usePayPalCardFieldsOneTimePaymentSession` in a component inside |
| `sdkInstance.findEligibleMethods({ currencyCode })`                                                                                                            | `useEligibleMethods({ payload: { currencyCode } })`                                                                                                                  |
| `<script src="https://www.paypal.com/sdk/js?client-id=…&currency=…">`                                                                                          | `<PayPalScriptProvider options={{ clientId: '…', currency: '…' }}>`                                                                                                  |
| `paypal.Buttons({ … }).render('#buttons')`                                                                                                                     | `<PayPalButtons … />` with the same options as props                                                                                                                 |
| `createPayLaterOneTimePaymentSession`, `createPayPalCreditOneTimePaymentSession`, `createVenmoOneTimePaymentSession`, `createPayPalGuestOneTimePaymentSession` | `PayLaterOneTimePaymentButton`, `PayPalCreditOneTimePaymentButton`, `VenmoOneTimePaymentButton`, `PayPalGuestPaymentButton`                                          |
| `createPayPalSubscriptionPaymentSession`, `createPayPalSavePaymentSession`, `createPayPalCreditSavePaymentSession`, `createVenmoSavePaymentSession`            | `PayPalSubscriptionButton`, `PayPalSavePaymentButton`, `PayPalCreditSavePaymentButton`, `VenmoSavePaymentButton`                                                     |
| Other sessions, such as Apple Pay or the messages about Pay Later                                                                                              | Keep them, with `sdkInstance` of `usePayPal()`                                                                                                                       |

- When you change from version 5 to 6, which only the user can decide: the buttons for cards, Pay Later and others go away, `createOrder` returns `{ orderId }` in place of the ID, and `data.orderID` is `data.orderId`.
- `actions.order.create` and `actions.order.capture` let the browser set the amount and take the money. They still work in version 5, but offer to move both to the server.
- Keep the endpoints that the project has. When there are none, add those of the README. The amount comes from the server, never from the browser. Store what the order is for, and deliver only after the server has captured it.
- `environment` is required for `PayPalProvider`. Ask the user whether they want to test or take real payments, and take `sandbox` when they do not know. The address of the API on the server has to match, and so do the client ID and the secret.
- Never ask for the secret, and never write it into the code. Name the environment variable, which must not be public, and let the user set it.
- Pages for `return_url` and `cancel_url` have to show the button again, only with `presentationMode="redirect"`.
- Card fields need `card-fields` in the `components` of `PayPalProvider`, together with `paypal-payments` when the PayPal button is there too, and a client ID of the user: `test` does not work. Tell the user that the PayPal account has to be allowed to take cards. After `submit`, capture the order on the server only when `state` is `succeeded`. Let the visitor pay again only when it is clear that no money has moved, not when the answer of the capture is missing.
- The other buttons need their part in `components`: `paypal-guest-payments`, `paypal-subscriptions` or `venmo-payments`, and `paypal-payments` for the rest. The console names the one that is missing. Pay Later and PayPal Credit stay hidden until `useEligibleMethods` in the same provider, or `eligibleMethodsResponse`, says that the visitor can use them, so a hidden button is no error. Pay Later is there for accounts of a few countries, PayPal Credit for those of the US and the UK, Venmo for the US.
- A subscription counts only when the server has read `status: 'ACTIVE'` from PayPal. A saved card or account needs the exchange of the setup token for a payment token on the server. Without it nothing is saved. Keep the payment token on the server. The README has both examples.
- On pages with `export const csr = false` the button and the card fields do nothing. Leave the existing one there, and tell the user.
- `@paypal/react-paypal-js` has the same names. Version 6 of the SDK is there in version 11 without a path, in versions 9 and 10 with `/sdk-v6`. Everything else there is version 5. The section "Migrating from `@paypal/react-paypal-js`" of the README lists what changes.

### Stripe

`Elements` with `PaymentElement` from `svelte-third-parties/stripe` takes a payment on the page, for an amount that the server of the project has worked out. For a Checkout Session, in which Stripe adds up the products, taxes and shipping, use `EmbeddedCheckoutProvider` with `EmbeddedCheckout` (the whole page of Stripe) or `CheckoutElementsProvider` from `svelte-third-parties/stripe/checkout` (a form of your own). All of them need `@stripe/stripe-js` 10.3 or a later 10, whose `loadStripe` loads the script. Read the "Stripe" section of the README, which has the examples for the page and for the server. A project that only sends visitors to a page of Stripe, with the `url` of a Checkout session or a payment link, needs nothing from this package.

| Hand-written                                                                                                                        | Replacement                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `<script src="https://js.stripe.com/…">` with `Stripe('pk_…')`                                                                      | `loadStripe('pk_…')` of `@stripe/stripe-js`, in the script of the component                                                       |
| `stripe.elements(options)`                                                                                                          | `<Elements {stripe} {options}>`                                                                                                   |
| `elements.create('payment', options)` with `mount('#form')`                                                                         | `<PaymentElement {options} />`. The other elements have a component each                                                          |
| `element.on('change', …)`                                                                                                           | `onChange={…}`                                                                                                                    |
| `elements.update({ amount })`                                                                                                       | Change the `options` of `Elements`                                                                                                |
| `stripe` and `elements` in a function                                                                                               | The `children` snippet of `Elements` passes both. In a component inside, `useStripe()` and `useElements()` have them as `current` |
| `stripe.initCheckoutElementsSdk` or `stripe.initCheckout`                                                                           | `CheckoutElementsProvider`. `useCheckoutElements()` has the session and its functions as `checkout`                               |
| `stripe.createEmbeddedCheckoutPage` or `stripe.initEmbeddedCheckout`, and `EmbeddedCheckout` of `svelte-stripe`                     | `EmbeddedCheckoutProvider` with `EmbeddedCheckout` inside, and the secret and the handlers in `options`                           |
| `<Elements {stripe} {clientSecret} bind:elements>` of `svelte-stripe`                                                               | `<Elements {stripe} options={{ clientSecret }}>`. The options of each element go into `options` too, and `onchange` is `onChange` |
| `Card`, `CardNumber`, `CardExpiry`, `CardCvc`, `Iban`, `Address`, `ExpressCheckout` and `PaymentMethodMessaging` of `svelte-stripe` | The same names with `Element` at the end.                                                                                         |

- Keep the endpoints that the project has. When there are none, add that of the README. The amount comes from the server, never from the browser, and has to be the same as in the `options`.
- Each order has one PaymentIntent. Store its ID with the order, and return the `clientSecret` of the same one for each try, also when the visitor has left the page and comes back. A second one could take the money twice. Only when its status is `canceled`, create a new one and store that ID. The same holds for a Checkout Session, which needs a new one only when its status is `expired`, or when it is `complete` and its PaymentIntent has the status `requires_payment_method`. Then a payment that takes days has failed.
- The server creates the Checkout Session with the `ui_mode` `embedded_page` or `elements`. Before the API version `2026-03-25.dahlia` they are `embedded` and `custom`, so look at the version that the project uses.
- Call an endpoint of the project for the `clientSecret` of `CheckoutElementsProvider` only in the browser, with `null` on the server.
- Deliver only after the webhook `payment_intent.succeeded`, not when the page behind `return_url` opens. For a Checkout Session, handle both `checkout.session.completed` and `checkout.session.async_payment_succeeded`, and deliver once, when the `payment_status` is not `unpaid`. When the project has no webhook, tell the user.
- Never ask for the secret key (`sk_…`) or the secret of the webhook (`whsec_…`), and never write them into the code. Name the environment variables, which must not be public, and let the user set them. With `pk_live_…` a payment is real, so ask for the test key while you work.
- Each element can be there once in the same `Elements`. A second one stays empty, and the console says which one it waits for.
- On pages with `export const csr = false` no form appears. Leave the existing one there, and tell the user.
- `@stripe/react-stripe-js` has the same names. The section "Migrating from `@stripe/react-stripe-js`" of the README lists what changes and what is missing.

## 8. Calendly, Cal.com and Typeform

`InlineWidget`, `PopupButton`, `PopupWidget` and `PopupModal` from `svelte-third-parties/calendly` show a Calendly booking page. They need no script from Calendly.

| Hand-written                                                   | Replacement                                                                                    |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `<div class="calendly-inline-widget" data-url="URL">`          | `<InlineWidget url="URL" />`                                                                   |
| `Calendly.initInlineWidget({ url, prefill, utm })`             | `<InlineWidget {url} {prefill} {utm} />`                                                       |
| A link or a button that calls `Calendly.initPopupWidget(…)`    | `<PopupButton url="URL" text="…" />`, or `PopupModal` for an element that has to stay as it is |
| `Calendly.initBadgeWidget({ url, text, color, … })`            | `<PopupWidget url="URL" text="…" color="…" />`                                                 |
| A `message` listener for `calendly.event_scheduled` and others | `useCalendlyEventListener({ onEventScheduled })`                                               |

- On pages with `export const csr = false` the components show no booking page. Leave the existing embed and its script there, and tell the user.
- Remove `widget.js` and `widget.css` from `assets.calendly.com` when nothing else uses them.
- Carry over the parameters of the URL, such as `hide_gdpr_banner=1`: leave them in `url`, or use `pageSettings`. Carry over the height: the default is 630 pixels.
- `data-resize="true"` has no counterpart. Set a height that fits, or follow `onPageHeightResize`.
- When the page already knows the visitor, for example after a login, offer `prefill`. Do not add it without asking, because it sends personal data to Calendly.
- `react-calendly` has the same names. The section "Migrating from `react-calendly`" of the README lists what changes.

`Cal` from `svelte-third-parties/cal` shows a Cal.com booking page, and `getCalApi` gives the function for popups. Read the "Cal.com" section of the README.

| Hand-written                                               | Replacement                                                                                                                                                                                                                                              |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The snippet that defines `window.Cal` and loads `embed.js` | Nothing. The component and `getCalApi` load the script                                                                                                                                                                                                   |
| `Cal('inline', { elementOrSelector, calLink, config })`    | `<Cal calLink="…" {config} />`                                                                                                                                                                                                                           |
| `Cal('ui', {…})` for an inline embed                       | The `ui` prop                                                                                                                                                                                                                                            |
| `Cal('on', { action, callback })` for an inline embed      | The `onEvent` prop, which gets `event.detail` of every event apart from internal ones such as `__iframeReady`. Check that its `type` is the `action`, unless that is `*`. When the project needs internal events, keep the instruction, with `getCalApi` |
| An element with `data-cal-link`                            | `onclick` with `getCalApi` and `modal`, which works from the first click on                                                                                                                                                                              |
| `Cal('floatingButton', {…})`                               | The same instruction with `getCalApi` in `onMount`, once, in the root layout                                                                                                                                                                             |

- Keep the event type, the `namespace` and the `config` of the snippet. `Cal.config.forwardQueryParams` has no prop: when the snippet sets it, tell the user.
- `config` with a name or an email address puts them into the URL of the iframe. Do not add them without asking.
- On pages with `export const csr = false` leave the existing embed as it is, and tell the user.
- `@calcom/embed-react` has the same names. The section "Migrating from `@calcom/embed-react`" of the README lists what changes.

`Widget`, `PopupButton`, `SliderButton`, `Popover` and `Sidetab` from `svelte-third-parties/typeform` show a form of Typeform. They need no script from Typeform. Read the "Typeform" section of the README.

| Hand-written                                                                                           | Replacement                                                                                                               |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `<div data-tf-live="…">`                                                                               | Nothing by itself: its ID is not that of the form. Ask the user for the address of the form, and take the ID after `/to/` |
| `<div data-tf-widget="ID">`                                                                            | `<Widget id="ID" />`                                                                                                      |
| `<button data-tf-popup="ID">`                                                                          | `<PopupButton id="ID">…</PopupButton>`                                                                                    |
| `<button data-tf-slider="ID">`                                                                         | `<SliderButton id="ID">…</SliderButton>`                                                                                  |
| `createWidget`, `createPopup`, `createSlider`, `createPopover` or `createSidetab` of `@typeform/embed` | The component with the same options as props                                                                              |
| `<div data-tf-popover="ID">`                                                                           | `<Popover id="ID" />`, once, in the root layout when the snippet is on every page                                         |
| `<div data-tf-sidetab="ID" data-tf-button-text="…">`                                                   | `<Sidetab id="ID" buttonText="…" />`, in the same place                                                                   |
| `data-tf-open`, `data-tf-open-value`                                                                   | `open` and `openValue`. A popup or slider that only opens by itself needs no content, and then shows no button            |

- Carry over the other `data-tf-` attributes: `data-tf-hide-footer` is `hideFooter`, `data-tf-hidden="a=1,b=2"` is `hidden={{ a: '1', b: '2' }}`, and `data-tf-on-submit` holds the name of a global function, which you pass as `onSubmit`. Carry over the height: the default is 500 pixels.
- `customIcon`, `buttonText` and `tooltip` show a string as text. When the snippet has HTML there, pass a Svelte snippet.
- `notificationDays` uses `localStorage` and `preventReopenOnClose` sets a cookie. When the project asks for consent to such storage, tell the user.
- Remove `embed.js` from `embed.typeform.com` when nothing else uses it.
- Do not add names or email addresses as `hidden` without asking, because Typeform saves them with the answer.
- Use `enableSandbox` for tests, and remove it afterwards: with it Typeform saves no answers.
- On pages with `export const csr = false` the components show no form. Leave the existing embed there, and tell the user.
- `@typeform/embed-react` has the same names. The section "Migrating from `@typeform/embed-react`" of the README lists what changes.

## 9. Google AdSense and other services

### Google AdSense

Replace each `<ins class="adsbygoogle">` by `Adsense`, and remove every `adsbygoogle.push({})`, also in `onMount`, `$effect` and `afterNavigate`. Replace all of them on a page: the script fills the first one that is empty, and a `push` that is left over throws.

```svelte
<script>
  import { Adsense } from 'svelte-third-parties/google-adsense';
</script>

<Adsense client="ca-pub-XXXXXXXXXXXXXXXX" adSlot="1234567890" responsive="true" style="min-height: 280px" />
```

- `data-ad-client`, `data-ad-slot`, `data-ad-format`, `data-ad-layout`, `data-ad-layout-key`, `data-full-width-responsive` and `data-adtest` become `client`, `adSlot`, `format`, `layout`, `layoutKey`, `responsive` and `adTest`. It is `adSlot`, not `slot`. Without `data-ad-format` the ad has a fixed size: pass `format=""` and keep the size in `style`.
- Leave the script of AdSense in `src/app.html` when it is there: the component uses it, and Auto ads and the approval of the site can depend on it. When it is not there, add none. For the approval put `<meta name="google-adsense-account" content="ca-pub-…" />` into `src/app.html`.
- Use only the IDs of the user, never made-up ones or those of an example. Do not click ads to test them, and do not add code that refreshes them by itself: Google forbids both.
- An ad in a layout stays the same after a navigation. When the user wants a new one for each page, put `{#key page.url.pathname}` around it.
- For Auto ads without a script in `src/app.html`, load it with `Script`, see the README. When the site has visitors from Europe, tell the user that Google requires a certified consent tool there for personalized ads, and that AdSense has one.
- On pages with `export const csr = false` no ad appears. Leave the existing units and their script there, and tell the user.
- From `@ctrl/react-adsense` and `react-adsense`: the section "Migrating from `@ctrl/react-adsense`" of the README lists what changes.

### Other services

For a service without a component of its own, use `Script`. Never use it for the script of a service that has one: that component then skips its setup, the consent defaults included. Only the script of AdSense for Auto ads is an exception. Place it in the root layout when every page needs it, else in the page that does.

```svelte
<script>
  import Script from 'svelte-third-parties/script';
</script>

<Script src="https://example.com/widget.js" trigger="idle" data-site="XYZ" />
```

- Take the URL and the attributes from the snippet of the service. Ask the user for the snippet if you do not have it, and do not write one from memory.
- Inline code of the snippet, such as a function that queues calls, goes in `$effect.pre` of the same component, without the part that creates the script element.
- A widget that draws into an element of the page is started in `onReady`, which also runs after a client-side navigation. One-time setup goes in `onLoad`.
- When the service has a package on npm that the project already uses, keep that.
- Do not replace scripts that the user did not mention.

## 10. Content Security Policy

Only when the project sets one (`csp` in `svelte.config.js` or in the `sveltekit()` options of `vite.config`, a `Content-Security-Policy` header in `hooks.server`, the hosting config or a `<meta>` tag): add the sources from the table in the "Rendering and Content Security Policy" section of the README, for the components you used. With `'strict-dynamic'` in `script-src`, the scripts of Google Analytics, Google Tag Manager, the pixels, `PlausibleProvider`, `UmamiAnalytics`, `FathomAnalytics`, Matomo, `MicrosoftClarity`, `CloudflareWebAnalytics`, `PostHogProvider`, `Adsense`, `Script`, `Map`, `ReCAPTCHA`, `HCaptcha`, `Turnstile`, `GoogleLogin`, PayPal, Stripe and `Cal` need neither a `script-src` source nor a nonce. A vector map still needs `'wasm-unsafe-eval'`. Ads of AdSense need such a policy, with a nonce: tell the user when theirs lists hosts instead. Do not add a policy to a project that has none.

## 11. Port from Next.js

The components, functions and props of `@next/third-parties/google` have the same names. Change the import to `svelte-third-parties/google`, then:

| Next.js                                                              | Svelte                                                                                                                                                                                       |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GoogleAnalytics` or `GoogleTagManager` in `app/layout`, `_app`      | The root layout, `src/routes/+layout.svelte`                                                                                                                                                 |
| The same components in one page                                      | That page's `+page.svelte`                                                                                                                                                                   |
| `onClick={() => sendGAEvent(…)}`                                     | `onclick={() => sendGAEvent(…)}`                                                                                                                                                             |
| `'use client'`                                                       | Nothing                                                                                                                                                                                      |
| `nonce={nonce}`                                                      | Nothing, see step 10. When the old app sets a policy (`middleware.ts`, `proxy.ts`, `next.config`, the hosting config), tell the user which sources it will need                              |
| `process.env.NEXT_PUBLIC_…`                                          | A public environment variable, see step 1                                                                                                                                                    |
| CSS that selects `[data-ntpc="YouTubeEmbed"]` or `"GoogleMapsEmbed"` | `style` or `class` on the component, because there is no wrapper element. The class must be in global CSS: a component's `<style>` does not reach into another component                     |
| `window.dataLayer.push(…)`                                           | `sendGTMEvent(…)`, or `sendGTMEvent(…, 'dataLayer')` when the app has more than one data layer. Without a name, the event goes to the layer of the `GoogleTagManager` that was rendered last |

`next/script` becomes `import Script from 'svelte-third-parties/script'`. `src`, `strategy="afterInteractive"`, `strategy="lazyOnload"`, `onLoad`, `onReady`, `onError` and attributes such as `id` and `data-*` stay as they are. The rest has no counterpart:

| `next/script`                                            | Svelte                                                                                |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `strategy="beforeInteractive"`                           | A `<script>` in `src/app.html`, only when the script really has to run before the app |
| `strategy="worker"`                                      | `strategy="lazyOnload"`. Tell the user that the script now runs on the main thread    |
| Inline code, as children or in `dangerouslySetInnerHTML` | `$effect.pre` in the component that renders it                                        |
| `stylesheets`                                            | `<link rel="stylesheet">` in `<svelte:head>`                                          |
| `crossOrigin`, `referrerPolicy`, `fetchPriority`         | The same names in lower case                                                          |

When the script belongs to a service that has a component here, such as gtag.js or `fbevents.js`, use that component instead. The components of `@vis.gl/react-google-maps` have the same names in `svelte-third-parties/google-maps`. The section "Migrating from `@vis.gl/react-google-maps`" of the README lists what changes. The same holds for `react-leaflet` and `svelte-third-parties/leaflet`.

## 12. Check

1. Run the project's type check and build. Report an error that has nothing to do with your change instead of fixing it.
2. Start the app and open a page in a browser, if you can. For Google Analytics and Google Tag Manager, the script (from `https://www.googletagmanager.com`, or from `gaScriptUrl` or `gtmScriptUrl` when it is set) must be requested once for each ID, with `trigger` only after its condition is met, and load without an error, `window.google_tag_manager` must exist, and the console must show no Content Security Policy error. A filled data layer is not enough: it is there even when the browser blocks the script. For the pixels, look for one request to `https://connect.facebook.net/en_US/fbevents.js`, or to `events.js` for each TikTok pixel, and for the page view, a request to `https://www.facebook.com/tr/` or `https://analytics.tiktok.com/api/v2/pixel`. With denied consent there must be no page view until the visitor agrees. Plausible sends nothing on `localhost` or from an automated browser, so check there only that its script loads and that `window.plausible.length` is `2`, which holds for every version of it. PostHog sends nothing from an automated browser either, so check that `posthog.__loaded` is `true` there. Mixpanel sends to `/track/` of `https://api-js.mixpanel.com` or of its `api_host`, or to the name for `track` in `api_routes` there, after five seconds or when you leave the page. Umami sends a request to `/api/send` of `https://gateway.umami.is` or of the user's own instance, which counts as a visit unless `domains` leaves the host out. Fathom requests an image from `https://cdn.usefathom.com/` for each page, Matomo sends to `matomo.php` of its `url`, Clarity to `/collect` of a host of `clarity.ms`, and Cloudflare to `https://cloudflareinsights.com/cdn-cgi/rum`. These and Mixpanel count too. With a wrong project ID Clarity sends nothing and shows no error. A `YouTubeEmbed` shows its poster and starts to play on click. So does a `VimeoEmbed`, whose thumbnail appears only after a request to `https://vimeo.com/api/oembed.json`. A `GoogleMapsEmbed` with a wrong or restricted key shows an error inside the iframe. A `Map` with one shows its `placeholder` again or a dialog, and the console names the reason. `ReCAPTCHA` with a wrong key shows an error in the widget and runs `onErrored`. Do not tick its checkbox or solve a challenge yourself: ask the user to send the form once. `GoogleReCaptchaProvider` shows its badge in the corner of the window also with a wrong key, so ask for a token and look at the answer of the server. `HCaptcha` with a value that is no key shows nothing and runs `onError`. The rule about challenges holds for it too. Without a browser, look for `<lite-youtube`, the link to `vimeo.com` and the Maps `src` in the HTML that the server renders. The scripts of Google Analytics, Google Tag Manager, the pixels, `Script`, `Map`, reCAPTCHA, hCaptcha, Turnstile, the Google sign-in, PayPal, Stripe and Cal.com are never in that HTML. `GoogleLogin` shows its button also with a wrong client ID: the console then says that the client ID is not found, or that the origin is not allowed for it. Never sign in yourself: ask the user to do it once. A PayPal button turns yellow when it comes near the viewport, and a click opens PayPal. Never approve a payment yourself, not even a test: ask the user to make one with a sandbox account. The form of Stripe appears without a scroll. With a wrong key it stays empty, and the console or `onLoadError` names the reason. Leave the test payment to the user too: Stripe [lists card numbers](https://docs.stripe.com/testing) for it. An `InlineWidget` and a `Cal` show the booking page once you scroll to them, and a popup after a click. Never complete a booking yourself: ask the user to make a test booking.
3. Tell the user what you added and replaced, what you left as it was and why, and what only they can do: the Enhanced Measurement setting, restricting the Maps API key to the site, the domains of the reCAPTCHA, hCaptcha or Turnstile key, the origins of the Google client ID, the live app of PayPal with its secret, and the keys, the webhook and the ways to pay in the account of Stripe.
