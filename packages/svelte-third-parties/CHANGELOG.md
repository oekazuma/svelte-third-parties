# svelte-third-parties

## 0.30.0

### Minor Changes

- b80cbb7: Add functions that check the token of a captcha on the server: `verifyReCaptchaToken` from `svelte-third-parties/google-recaptcha/server`, `verifyHCaptchaToken` from `svelte-third-parties/hcaptcha/server` and `verifyTurnstileToken` from `svelte-third-parties/turnstile/server`. They never throw, and nobody passes when a key is missing or the service cannot be reached. `verifyTurnstileToken` has the name, the options and the reasons of the one in `@marsidev/react-turnstile/server`, apart from `region`.

## 0.29.0

### Minor Changes

- 88710b2: Add `npx sv add svelte-third-parties`. The Svelte CLI installs the package, asks for the services and their IDs, and adds them to the root layout, together with the code that counts navigations. It knows Google Analytics, Google Tag Manager, Meta Pixel, TikTok Pixel, Plausible, Umami, Microsoft Clarity, Cloudflare Web Analytics, Fathom, Matomo, PostHog and Mixpanel.

## 0.28.0

### Minor Changes

- 6fdf642: `createProxy` also sends Matomo and the containers of its Tag Manager through your own domain. Set `matomo: { path, url, token_auth }`, and pass the path as `url` with `jsTrackerFile="script.js"` and `phpTrackerFile="send"`. With the token, which never reaches the browser, Matomo takes the address of the visitor from the proxy.

## 0.27.0

### Minor Changes

- 71c307b: Add Matomo with `svelte-third-parties/matomo`. `MatomoAnalytics` loads the tracker, and `trackPageView` counts client-side navigations with the title, the address and the former page. `push`, `sendEvent`, `pushTagManager` and the options have the names of `@socialgouv/matomo-next`. `MatomoTagManager` loads a container of the Matomo Tag Manager.

## 0.26.0

### Minor Changes

- 8d7a98d: `createProxy` also sends Google Analytics, Google Tag Manager and Google Ads through your own domain, with the Google tag gateway. Set `google: { path, id }`, and pass the path with a slash at the end as `gaScriptUrl` or `gtmScriptUrl`. The proxy exchanges with Google only the cookies of its own tags, and on Vercel and Cloudflare it tells Google the country of the visitor for consent per region. Blockers that go by the domain let the reports of Google Analytics through then. Lists such as EasyPrivacy still stop most of them, and Google Ads sends most of its reports directly.

## 0.25.0

### Minor Changes

- 17a6382: `createProxy` also sends the requests of Mixpanel through your own domain: events, profiles, groups, feature flags and session recordings. Set `mixpanel: { path, api_host }`, and the path as `api_host` of `MixpanelProvider`. With the name `events` in `api_routes`, common block lists let the events through. The proxy still passes on no cookies of your site, and no credentials except the project token of Mixpanel.

## 0.24.0

### Minor Changes

- 15acde0: Add `svelte-third-parties/mixpanel`. `MixpanelProvider` loads the core of `mixpanel-browser` after the page is there, a third of the size of the whole library, and the recorder only when a session is recorded. `mixpanel` has all of its functions. Calls from before it has loaded wait, and keep their time and their page. The names and props are those of `react-mixpanel-browser`. `mixpanel-browser` is an optional peer dependency, from version 2.85.0 on.

## 0.23.0

### Minor Changes

- 6e42a37: Add `createProxy` in `svelte-third-parties/proxy`, a `handle` hook for SvelteKit that sends the requests for Plausible, Umami and PostHog through your own domain. It takes the options of `withPlausibleProxy` of `next-plausible`, and passes on no cookies or credentials of your site.

## 0.22.0

### Minor Changes

- 477908d: Add `svelte-third-parties/posthog`. `PostHogProvider` loads `posthog-js` after the page is there, and `posthog` has all of its functions, which wait until it has loaded. `useFeatureFlagEnabled` and the other functions for feature flags, `PostHogFeature` and `PostHogCaptureOnViewed` have the names and props of `@posthog/react`. `posthog-js` is an optional peer dependency.

## 0.21.0

### Minor Changes

- deda3cc: Add `svelte-third-parties/clarity`, `svelte-third-parties/fathom` and `svelte-third-parties/cloudflare-web-analytics`. `MicrosoftClarity` loads Microsoft Clarity, and `Clarity` has the functions of `@microsoft/clarity`. `FathomAnalytics` loads Fathom, with the functions of `fathom-client`. `CloudflareWebAnalytics` loads Cloudflare Web Analytics. Calls from before the script wait for it, and nothing fails when a content blocker stops it.

## 0.20.0

### Minor Changes

- 485a12b: Add address completion to `svelte-third-parties/google-maps`. `PlaceAutocomplete` shows the field of Google for addresses and names of places, and a plain field when a content blocker stops Google. `useAutocompleteSuggestions` gives the data for a field of your own, and `useMapsLibrary` loads a library of the API, also on a page without a map.

## 0.19.0

### Minor Changes

- 73209ac: Add `svelte-third-parties/plausible` and `svelte-third-parties/umami`. `PlausibleProvider` and `usePlausible` have the props and types of `next-plausible` 4. `UmamiAnalytics` loads Umami, and `umami` has its functions. Events from before the script wait for it, and nothing fails when a content blocker stops it.

## 0.18.0

### Minor Changes

- 18512a2: Add `Adsense` for the ad units of Google AdSense in `svelte-third-parties/google-adsense`, with the props of `@ctrl/react-adsense`, apart from `adSlot` in place of `slot`, and without `pageLevelAds`. It loads the script, waits until the ad has a width, and shows a `fallback` when there is no ad.

## 0.17.0

### Minor Changes

- f22e59d: Add the other parts of `react-leaflet` to `svelte-third-parties/leaflet`: `Circle`, `CircleMarker`, `Polyline`, `Polygon`, `Rectangle`, `GeoJSON`, `ImageOverlay`, `VideoOverlay`, `SVGOverlay`, `WMSTileLayer`, `LayerGroup`, `FeatureGroup`, `LayersControl` and `Pane`. Shapes follow arrays that change in place, and `GeoJSON` follows its `data` and what its `style` function reads.
- 9e60181: Add maps with Leaflet in `svelte-third-parties/leaflet`: `MapContainer`, `TileLayer`, `Marker`, `Popup`, `Tooltip`, `ZoomControl`, `ScaleControl`, `AttributionControl`, `useMap`, `useMapEvent` and `useMapEvents`. The names are those of `react-leaflet`. It needs `leaflet` 1.9, which is an optional peer dependency. Pages with a map can be rendered on the server, the CSS and the images of the pins need no setup, the map follows its center, its zoom and the size of its element, and a pin can be a snippet.

## 0.16.0

### Minor Changes

- 361de3a: Add the Checkout of Stripe. `EmbeddedCheckoutProvider` and `EmbeddedCheckout` in `svelte-third-parties/stripe` show its payment page inside of yours. `svelte-third-parties/stripe/checkout` has `CheckoutElementsProvider`, `useCheckoutElements` and seven elements for a form of your own. The names are those of `@stripe/react-stripe-js`. Another `clientSecret` shows the new session, and errors of the session go to `onError`.
- 41ac383: Add the payment form of Stripe and its other elements in `svelte-third-parties/stripe`: `Elements`, `PaymentElement`, `ExpressCheckoutElement`, `AddressElement`, the fields for cards and more, `useStripe` and `useElements`. The names are those of `@stripe/react-stripe-js`. It needs `@stripe/stripe-js` 10.3 or a later 10, which is an optional peer dependency. Another `clientSecret` draws the form anew, options that Stripe refuses go to `onError`, and an element waits for the former one of its type during a transition.

## 0.15.0

### Minor Changes

- a925a62: Add `InstagramEmbed` for posts, reels and profiles of Instagram in `svelte-third-parties/instagram`. The name and the main props are those of `react-social-media-embed`. It needs no script from Instagram, keeps the place of the post free while it loads, and leaves a link when the post cannot be shown.

### Patch Changes

- c053120: Shorten the description of the agent skill to less than 1,024 characters, the limit of the Agent Skills specification.

## 0.14.0

### Minor Changes

- 7fcfc28: Add `Popover` and `Sidetab` for forms of Typeform in `svelte-third-parties/typeform`. The form opens beside the page, which stays usable, and fills the screen in small windows. All four popups can now open by themselves with `open`, `openValue`, `preventReopenOnClose` and `respectOpenModals`. A `Popover` or `Sidetab` that opens beside the page by itself leaves the focus where the visitor is typing.
- 517ef60: Add `Widget`, `PopupButton` and `SliderButton` for forms of Typeform in `svelte-third-parties/typeform`. The names and props are those of `@typeform/embed-react`. They need no script from Typeform. The popups keep the keyboard inside and give the focus back to the button. New objects with the same values and new handlers do not load the form again.

### Patch Changes

- e4d5d9e: All components compile and run with Svelte 5.0.0, the lowest version that `peerDependencies` allows.
  
  `YouTubeEmbed` did not compile before 5.20.3. With Svelte before 5.14.4 and a new version of its dependency `esrap`, almost no component compiled, because the published files had types in them. They are plain JavaScript now. `PopupButton` and `PopupWidget` of Calendly made the server throw with Svelte before 5.25.6 and that version of `esrap`.
  
  With Svelte before 5.57.2 `GoogleMapsEmbed` still requests its map twice on a page that the server has rendered, because Svelte puts the iframe in place again.

## 0.13.0

### Minor Changes

- 3648e6a: Add card fields for version 6 of the PayPal SDK: `PayPalCardFieldsProvider` with `PayPalCardNumberField`, `PayPalCardExpiryField`, `PayPalCardCvvField` and `PayPalCardNameField`. `usePayPalCardFieldsOneTimePaymentSession` takes a payment with them, and `usePayPalCardFieldsSavePaymentSession` saves a card. The names and props are those of `@paypal/react-paypal-js`. A second click during a payment sends nothing, and a payment ends with an error when the form leaves the page.
  
  `useEligibleMethods` asks PayPal which ways to pay the visitor has, and `eligibleMethodsResponse` of `PayPalProvider` takes the answer that your server already has.
  
  A script of PayPal that the browser blocks is requested once, not twice, when a button and `usePayPal` ask for it. `forceReRender` of `PayPalButtons` tells an empty list from an empty object.
- e4a2f5d: Add the other buttons of version 6 of the PayPal SDK, with the names and props of `@paypal/react-paypal-js`: `PayLaterOneTimePaymentButton`, `PayPalCreditOneTimePaymentButton`, `PayPalGuestPaymentButton` for cards without an account, `VenmoOneTimePaymentButton`, `PayPalSubscriptionButton`, and `PayPalSavePaymentButton`, `PayPalCreditSavePaymentButton` and `VenmoSavePaymentButton`, which save an account without a payment. Each of them has a function for a button of your own, such as `usePayPalSubscriptionPaymentSession`.
  
  Pay Later and PayPal Credit show their button when PayPal offers them to the visitor. `usePayPal()` has the answer as `eligiblePaymentMethods`.

## 0.12.0

### Minor Changes

- 9f59c27: Add `svelte-third-parties/paypal/sdk-v5` with `PayPalScriptProvider`, `PayPalButtons` and `usePayPalScriptReducer`, for version 5 of the PayPal SDK. They take the props of `@paypal/react-paypal-js`, so code that uses these names can move over. Another currency or another provider does not end the payments of other buttons.
  
  The README no longer says that versions 5 and 6 of the SDK can share a page, because PayPal advises against it.

## 0.11.0

### Minor Changes

- 69fffd8: Add `svelte-third-parties/paypal` with `PayPalProvider`, `PayPalOneTimePaymentButton`, `usePayPalOneTimePaymentSession` and `usePayPal`, which take payments with version 6 of the PayPal SDK. The names and props are those of `@paypal/react-paypal-js` 11.

## 0.10.0

### Minor Changes

- fae88ae: Add `useGoogleLogin`, `hasGrantedAllScopesGoogle` and `hasGrantedAnyScopeGoogle` to `svelte-third-parties/google-oauth`. They ask visitors for access to their data at Google, with the names and the options of `@react-oauth/google`. The script loads after the page and ahead of the click. A click that comes before it waits, and `onNonOAuthError` runs when the script is blocked.
- 0e821cd: Add `svelte-third-parties/google-oauth` for Sign in with Google: `GoogleOAuthProvider`, `GoogleLogin`, `useGoogleOneTapLogin`, `useGoogleOAuth` and `googleLogout`. They have the names and the props of `@react-oauth/google`, and the README lists the differences. Buttons and One Tap with the same settings share one setup of Google. The script loads when a button comes near the viewport, and for One Tap after the page has loaded. The place of a button is kept free, and each button has its own `onSuccess`. `googleLogout` also stops the automatic sign-in of Chrome, which `disableAutoSelect` of Google does not.

## 0.9.0

### Minor Changes

- 14e549a: Add `svelte-third-parties/cal` with `Cal` and `getCalApi`, for Cal.com booking pages in the page, in popups and behind a floating button. They have the names and the props of `@calcom/embed-react`. The script loads when the booking page comes near the viewport, and `ui` and `onEvent` set the look and report bookings without loading it earlier. Several booking pages work on one page without a `namespace`.
- df5df66: Add `svelte-third-parties/hcaptcha` with `HCaptcha`, `HCaptchaProvider` and `useHCaptcha`, for the checkbox and the invisible type of hCaptcha. They have the names and the props of `@hcaptcha/react-hcaptcha`. The checkbox loads near the viewport and keeps its place free, and reCAPTCHA keeps working on the same page.
- 6649e28: Add `svelte-third-parties/turnstile` with `Turnstile` for Cloudflare Turnstile. It has the name of `@marsidev/react-turnstile` and most of its props, and the README lists the differences. A visible widget loads near the viewport and keeps its place free. `execute()` and `getResponsePromise()` load the script when that has not happened yet. Each call of `execute()` gets a new token. `getResponsePromise()` gives the present token while it has not expired, and otherwise waits for the next one.
- 87c8b80: Add `svelte-third-parties/x` with `Tweet` for posts of X, formerly Twitter. The server renders a link, and the post loads near the viewport. The link, or the `fallback` of the page, stays when the post has been deleted or the script is blocked.

### Patch Changes

- 399871d: Fix three problems of `ReCAPTCHA`. Its element no longer has the class `checkbox`, which daisyUI styles. The checkbox keeps its token when the page spreads a new object with the same props. A call of `executeAsync()` in an `$effect` of the page no longer runs twice.

## 0.8.0

### Minor Changes

- 2a82be3: Add `svelte-third-parties/calendly` with `InlineWidget`, `PopupButton`, `PopupWidget`, `PopupModal` and `useCalendlyEventListener`, for Calendly booking pages. They have the names and the props of `react-calendly`, need no script from Calendly and load the booking page only when the visitor comes near it or opens the popup. Names, email addresses and answers go to Calendly in a message and not in the URL.

## 0.7.0

### Minor Changes

- ff69f08: Add `GoogleReCaptchaProvider`, `useGoogleReCaptcha` and `GoogleReCaptcha` to `svelte-third-parties/google-recaptcha`, for the keys of Google reCAPTCHA that give a score (v3). They have the names and the props of `react-google-recaptcha-v3`. `executeRecaptcha()` is always there, loads the script when it has to and rejects when there is no token.

### Patch Changes

- 30d8d70: Fix the camera of `Map` in `svelte-third-parties/google-maps`. A page that spreads the camera and writes it back, as in `<Map {...camera} onCameraChanged={({ detail }) => (camera = detail)} />`, no longer breaks or creates the map again and again. A vector map keeps its `heading` and a `zoom` with a fraction, also when it is created again.

## 0.6.0

### Minor Changes

- 5c3a861: Add `MarkerClusterer`, `StaticMap` and `createStaticMapsUrl` to `svelte-third-parties/google-maps`. `MarkerClusterer` puts markers that are close to each other into one cluster, which can show your own content. `StaticMap` shows a map as an image, without JavaScript.
- e910243: Add `ReCAPTCHA` to `svelte-third-parties/google-recaptcha`. It shows the checkbox of Google reCAPTCHA near the viewport, or works without one, and has the props of `react-google-recaptcha`. `executeAsync()` gives a new token each time.

## 0.5.0

### Minor Changes

- df8e6c4: Add `Circle`, `Polygon`, `Polyline`, `Rectangle` and `MapControl` to `svelte-third-parties/google-maps`. The visitor can drag and edit a shape when it has a handler for its changes. `MapControl` puts your own elements between the controls of the map.
- 9cc35fb: Add interactive Google Maps in `svelte-third-parties/google-maps`: `APIProvider`, `Map`, `AdvancedMarker`, `Pin`, `InfoWindow` and `useMap`, with the names and props of `@vis.gl/react-google-maps`. The API loads when a map comes near the viewport.

## 0.4.0

### Minor Changes

- 13b0f6e: Add the Meta Pixel and the TikTok Pixel
  
  - `MetaPixel`, `sendMetaEvent` and `updateMetaConsent` from `svelte-third-parties/meta`
  - `TikTokPixel`, `sendTikTokEvent` and `updateTikTokConsent` from `svelte-third-parties/tiktok`
  
  Both components queue events until their script has loaded, hold them until the visitor agrees with `defaultConsent="denied"`, and take the same `trigger` as the Google components.
- fe65fd7: Add `Script` from `svelte-third-parties/script`
  
  It loads the script of any service that has no component of its own, and works like `next/script`: `onLoad`, `onReady`, `onError` and `strategy` have the same names. It also takes the `trigger` of the other components, loads each URL once, and tries again after a failed load.
  
  The Google, Meta and TikTok components also load a script again that failed, when they are rendered the next time.
- 2ff0577: Add `VimeoEmbed` from `svelte-third-parties/vimeo`
  
  It shows the thumbnail and loads the Vimeo player on click. On iPhone and iPad the player loads when it comes near the viewport and replaces the thumbnail, so that the first tap plays the video with sound. `events` and `getPlayer()` give access to the Vimeo Player SDK, which is loaded only when you use them.

## 0.3.0

### Minor Changes

- 010a73b: feat: load the Google scripts later, react to YouTube player events, and show sharper posters
  
  - `GoogleAnalytics` and `GoogleTagManager` accept `trigger`, which loads the script when the browser is idle or at the first interaction, and `onBeforeStart` for commands that have to come first.
  - `GoogleAnalytics` accepts `gaScriptUrl`, for server-side tagging or a Google tag gateway.
  - `YouTubeEmbed` accepts `events`, the handlers of the YouTube IFrame Player API.
  - `YouTubeEmbed` shows a poster with a width of 1280 pixels on wide and high-density screens, and still plays when a content blocker stops the player API.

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
