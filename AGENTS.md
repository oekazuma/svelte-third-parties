# svelte-third-parties Coding Agent Guide

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

This is a **pnpm workspace monorepo** driven through the Vite+ `vp` CLI (`vp install`, `vp run`, `vp exec`). The pnpm version is pinned via `packageManager` and the Node version via `devEngines.runtime` in the root `package.json`. All shared dependency versions live in the `catalog:` block of `pnpm-workspace.yaml`; package `package.json` files reference them via `"catalog:"` and should not pin versions directly (the published package's runtime `dependencies` are the exception).

Workspace members:

- `packages/svelte-third-parties/` — the published library (the only public package). Source is in `src/lib/`, unit tests in `tests/`. Its `README.md` is the user documentation. `README.ja.md`, here and in the root, is the Japanese translation, so change both together.
- `tests/svelte-5/` — a SvelteKit app dedicated to **Playwright e2e tests**. New component behavior must be verified here.
- `example/` — a runnable SvelteKit demo. It has no tests of its own, but CI builds it as a smoke check.

## Common commands

Run from the repo root. If `vp` is not installed globally, use `pnpm install` and `pnpm exec vp`.

```bash
vp install                 # install workspace deps
vp run package             # svelte-kit sync && svelte-package && compile with the lowest Svelte && publint (library output -> packages/svelte-third-parties/dist)
vp run check               # svelte-check across workspaces
vp run lint                # vp check (Oxfmt + Oxlint) && eslint .
vp run format              # vp fmt .
vp run test                # Vitest in the library, Playwright in tests/svelte-5
```

```bash
vp run --filter svelte-third-parties test                              # unit tests only
cd tests/svelte-5 && vp exec playwright test --project=chromium        # one browser
```

**`tests/svelte-5` and `example` resolve `svelte-third-parties` from `dist/`.** Run `vp run package` first whenever you change library source.

## Library architecture

Each vendor has its own entry point: `svelte-third-parties/cal`, `/calendly`, `/clarity`, `/cloudflare-web-analytics`, `/fathom`, `/google`, `/google-adsense`, `/google-maps`, `/google-oauth`, `/google-recaptcha`, `/hcaptcha`, `/instagram`, `/leaflet`, `/meta`, `/mixpanel`, `/paypal`, `/paypal/sdk-v5`, `/plausible`, `/posthog`, `/stripe`, `/stripe/checkout`, `/tiktok`, `/turnstile`, `/typeform`, `/umami`, `/vimeo` and `/x` (`src/lib/<vendor>/index.ts`, listed in `exports` of `package.json`). `google` mirrors the props of `@next/third-parties/google`, `google-adsense` those of `@ctrl/react-adsense`, `google-maps` those of `@vis.gl/react-google-maps`, `google-oauth` those of `@react-oauth/google`, `google-recaptcha` those of `react-google-recaptcha` and `react-google-recaptcha-v3`, `hcaptcha` those of `@hcaptcha/react-hcaptcha`, `turnstile` those of `@marsidev/react-turnstile`, `plausible` those of `next-plausible` 4, `fathom` those of `fathom-client`, `clarity` those of `@microsoft/clarity`, `posthog` those of `@posthog/react`, `mixpanel` those of `react-mixpanel-browser`, `paypal` those of `@paypal/react-paypal-js` 11, `stripe` those of `@stripe/react-stripe-js`, `calendly` those of `react-calendly`, `cal` those of `@calcom/embed-react`, `typeform` those of `@typeform/embed-react`, `x` those of `react-tweet`, `instagram` those of `react-social-media-embed`, and `leaflet` those of `react-leaflet`. `/script` has `Script` for every other service, which mirrors `next/script`. `/proxy` has `createProxy`, the only part that runs on the server alone. Its options for Plausible are those of `withPlausibleProxy` of `next-plausible`. `umami` has the names of the tracker of Umami itself. `src/lib/load-script.ts`, `src/lib/tracker.ts`, `src/lib/client.ts`, `src/lib/css-size.ts` and `src/lib/https-url.ts` are shared, everything else belongs to one vendor. The library must not import SvelteKit modules such as `$app/*`, because it also supports Svelte without SvelteKit.

### Behaviors that are easy to break

- `GoogleAnalytics` and `GoogleTagManager` initialize in `$effect.pre`, not `onMount`. Children run `onMount` before their parents, so events sent there would be queued before the `config` command.
- gtag.js ignores plain arrays in the data layer, so `ga.ts` pushes `arguments` objects.
- `loadScript` skips both the initialization and the script when the page already has the same URL. Remounts and duplicate components rely on it. With `trigger` the commands are queued at once and only the script waits, so it also remembers the URLs it has initialized. A script that failed is removed, so the next component loads it again, without repeating the commands.
- `fbevents.js` stops reading its queue at `consent revoke`, so the stub in `meta/pixel.ts` keeps one consent command, the latest, at the front.
- `events.js` of TikTok replaces the methods of `window.ttq`, so the stub must not define them again for the next pixel. `holdConsent` keeps events and `revokeConsent` drops them, which is why `defaultConsent` uses the first.
- All Meta pixels share one script URL, so `meta/pixel.ts` remembers the pixel IDs it has started instead of relying on `loadScript`.
- Umami keeps a `window.umami` that is there already, so the queue for early calls must not stand in for it. `tracker.ts` lets the calls wait in the library. It also ends the waiting when the script is blocked, so that code after `await umami.track()` and the `callback` of Plausible still run.
- Instances of Umami before 3.5 do not read `window.umamiConfig`, so `umami.ts` passes the options as attributes, and `beforeSend` as the name of a global function.
- The scripts of Plausible before 3.1 do not set `window.plausible.l`. `hasRun` in `plausible.ts` therefore looks at the number of parameters of the function on `window`: two for every version of the script, none for the line that collects events before it, which many pages have without the script. The current one writes its defaults into the object that `init` gets, and starts only when it finds options in `window.plausible.o` or when `init` is called.
- `createProxy` has a type of its own for the event, because SvelteKit 2 and 3 export `Handle` from different modules.
- Hosts add credentials to the requests of the visitor, such as `x-vercel-oidc-token`. `proxy/index.ts` therefore has a list of the headers that may pass, not of those that may not.
- A page that a service answers with through the proxy runs on the origin of the site, and its scripts can read the cookies. `content-security-policy: sandbox` prevents that in Chromium, Firefox and WebKit, and changes nothing for scripts and `fetch`.
- Umami prefers `cf-connecting-ip` to `x-forwarded-for`. Behind Cloudflare, where Umami Cloud is too, that is the address of the site's server, so all visitors would look like one. The proxy therefore writes the address into `payload.ip`, which comes before both. Umami 2 refuses a report with something else than an address there.
- An environment variable that `src/env.ts` does not declare is `undefined` in SvelteKit 3. `createProxy` therefore refuses `src: undefined` for Umami, in place of sending the reports for another instance to Umami Cloud. It does so at the first request, because SvelteKit 3 runs the hooks during the build too, where such a variable can be missing.
- SvelteKit adds or removes the slash at the end of an address before `handle` runs, depending on `trailingSlash` and on whether a page matches every address. PostHog takes the addresses of its API both ways, according to its source. For files the proxy removes the slash.
- EasyPrivacy blocks `/i/v0/e/` of PostHog on every domain, and PostHog tells its script to use this path. The proxy does not rename it, because the list would follow.
- The defaults of `createProxy` are the real services. A trial app for it must refuse to start without the address of a stand-in, or made-up reports reach them. `wrangler dev` removes `cf-connecting-ip` from what a Worker sends.
- Plausible sends nothing on `localhost` unless `captureOnLocalhost` is set, and nothing from an automated browser unless `window.__plausible` is `true`. For checks with the real scripts serve the page on a made-up host, and answer the requests to `/api/event` and `/api/send` yourself, so that no visit reaches anybody's numbers. A site-specific script reports for its own site, so never put the URL of one into the repository.
- The tag of Clarity throws when there is no `window.clarity` with a queue, so `initClarity` adds one also when nothing is called. The tag for a made-up project is empty. For checks with the real one keep the tag of a real project outside of the repository, and answer the requests to `clarity.ms` yourself.
- At each navigation Clarity stops and starts as a new page, and forgets tags and identifiers. After a `consentv2` with `denied` it starts anew too, and then asks the consent mode of Google again. That is why a `granted` of Google wins.
- With `data-spa` Fathom counts at `pushState`, when the page still has its former canonical address. The README therefore calls `trackPageview` in `afterNavigate`. Fathom reads the address from the page when it is called, so all calls of `trackPageview()` that have waited for the script become one for the page that is open then, and none beside the automatic page view. The element of the script says whether there is one, because it can be that of the page, with other settings.
- `blockTrackingForMe` and `enableTrackingForMe` of Fathom call `alert`, which stops a browser that you control.
- On the server the default export of `posthog-js` has no functions, unless the package is part of the bundle. `posthog/client.ts` therefore imports it in the browser only, and `posthog` stands in for it from the start. A call without any provider is dropped with a warning, so that nothing from before a consent is sent later.
- PostHog takes the time, the address and the title of an event from the moment it sends it. With `trigger="interaction"` the first click can already have opened another page then. `keepOrigin` in `posthog/client.ts` therefore passes on the time and the address, without what PostHog would leave out of it. The title of a `$pageview` cannot be passed on, because PostHog overwrites it.
- After `init` PostHog has the flags of the last visit, but tells it neither with `onFeatureFlags` nor with `hasLoadedFlags`. `PostHogProvider` therefore reads them once more by itself.
- To read a flag sends `$feature_flag_called`, which runs `before_send` of the page. That is why `flags.svelte.ts` reads them in an effect with `untrack`: a page that changes a state there would throw in a `$derived`.
- PostHog counts a navigation at `pushState`, when the page still has its former title. The README therefore sends the page views in `afterNavigate`. `opt_out_capturing_by_default` alone still stores cookies.
- With flags in `bootstrap` the current `posthog-js` (seen with 1.467) does not ask for new ones at the start, unless something else, such as surveys, needs them. Version 1.336 does.
- For checks with the real `posthog-js` use a made-up host and answer it yourself. It ignores automated browsers without `opt_out_useragent_filter`, and sends readable JSON with `disable_compression` and `request_batching: false`.
- `mixpanel-browser` contains the recorder. The smaller modules in its `src/loaders` ask the CDN of Mixpanel for `__MP_RECORDER_FILENAME__`, a placeholder that is left in the package (seen with 2.88.0). `mixpanel/client.ts` therefore starts `src/mixpanel-core.js` with a loader of its own, which takes the recorder and the rules for flags from `dist`. Do not import `src/recorder` or `src/targeting`: they need `json-logic-js`, a CommonJS module, which fails in the dev server of Vite.
- Without its rules, a flag of Mixpanel that waits for an event keeps the fallback, and nothing tells so. The flag `late` in `mixpanel.test.ts` checks them.
- With `track_pageview: 'full-url'` and `autocapture` Mixpanel counts a page at `pushState`, with its former title. `set_config` with `autocapture` or `record_heatmap_data`, also with the same value as before, counts the page again, so `mixpanel/client.ts` leaves them out unless they have changed.
- `time_event` of Mixpanel takes the start from the moment of its call, and `track` the end. For calls that wait, `mixpanel/client.ts` corrects both through `persistence`, which is not documented.
- Versions of `mixpanel-browser` before 2.85 ignore `consent_mode` and would count without a consent. That is why the peer dependency starts there.
- For checks with the real `mixpanel-browser` use a made-up token and host and answer it yourself. It sends readable JSON with `api_payload_format: 'json'` and `batch_requests: false`.
- EasyPrivacy blocks `/track/?verbose=` of Mixpanel on every domain. `createProxy` therefore takes `events` for it. The name `track` without a slash is not enough: when a page with `trailingSlash: 'always'` takes every address, SvelteKit redirects it to the blocked one.
- For flags, recordings and settings Mixpanel sends the project token as a user without a password in `Authorization`, and according to its documentation refuses the flags without it. The proxy passes on this header only for these paths and only in this form, because a login of the site itself can be there. It cannot tell the token from such a login with an empty password.
- After `identify` no flag of Mixpanel waits for an event until it has asked for the flags again.
- `core-js`, which `posthog-js` depends on, has an install script that only prints an advertisement. `allowBuilds` in `pnpm-workspace.yaml` refuses it, because `pnpm install` fails without a decision.
- Cloudflare adds its script to proxied sites under another URL, so `CloudflareWebAnalytics` uses `requestSingle`.
- Scripts are created with `document.createElement`. A nested `<script>` in a Svelte template is raw text (`{expressions}` are not interpolated) and would need a CSP nonce.
- In Safari, `lite-youtube` elements cloned from a template before `customElements.define` get no registry and are never upgraded. `customElements.initialize` fixes it, and only the WebKit e2e run after a client-side navigation catches a regression.
- `lite-youtube.ts` overrides methods of `lite-youtube-embed` so that videos always play from `youtube-nocookie.com`, and reads the player that it prepares on iPhone and iPad to attach `events`. The dependency is pinned to an exact version for that reason. When you update it, check that these methods and `preparedPlayer` still work the same way, and that one tap still plays the video in Safari on an iPhone.
- On iPhone and iPad, Vimeo videos that the page starts are often muted, also when the `play` command is sent to a loaded player during the tap. `VimeoEmbed` therefore shows the loaded player and lets the visitor tap that. The WebKit of Playwright does not reproduce it reliably, so check a change here with a real video in the iOS Simulator, at the width of the screen.
- The Vimeo SDK is the one script that is loaded with `import()`, which needs no nonce and reports failures. It is a UMD file, so this relies on its fallback to `globalThis`.
- `Script` calls `onLoad` also when its component is already gone, as `next/script` does, because the setup in it runs only once. `onReady` is skipped then, because it may need elements of the component.
- `requestScript` cannot tell whether a script that this library did not add has loaded, so it only waits for the page to load.
- The prop of `Adsense` is `adSlot`, because Svelte takes `slot="…"` on a component inside another component for the name of a slot, and refuses `slot={…}` there.
- `adsbygoogle.push({})` takes the first `ins.adsbygoogle` of the page that has no ad. `Adsense` therefore adds this class only when it is its turn. An element without a width makes `push` throw and never gets an ad after that. Commands that are queued before the script runs throw outside of any call when their element is gone, so `Adsense` sends them only after that. It never requests a second ad by itself, because the policies of Google forbid it.
- For checks with the real script of AdSense use a made-up publisher ID, and answer `/pagead/ads` yourself, so that no request for an ad reaches Google. Never click an ad.
- `defaultConsent` has to be queued before every other command, and `updateConsent` replays the choice to components that load later.
- `GoogleMapsEmbed` renders its iframe with `<svelte:element>`. For an `<iframe>` with spread attributes Svelte renders inline `onload` handlers, which a strict CSP blocks.
- `google.maps.importLibrary` does not exist yet at the `load` event of the Maps script. It exists when Google calls the `callback` of the URL. The stand-in for the API in `tests/google-maps.test.ts` does the same.
- Google moves the content of `AdvancedMarker`, `InfoWindow` and `MapControl` onto the map. The hidden element around it stays in place, because Svelte can only remove a component whose outer element is where it put it.
- `Map.svelte` compares each camera value with the map before it moves it, and has one effect for each of them. Otherwise a page that writes the camera back in `onCameraChanged` fights with the visitor.
- When a page spreads an object into a component and replaces it, every prop counts as changed. The documentation of `@vis.gl/react-google-maps` does so with `{...cameraProps}` at each camera event. `Map.svelte` therefore compares the options that need a new map as text, and leaves out the `bounds` of the event, which Google would take over as the bounds of the map.
- Google drops the `heading` of a new vector map and rounds its `zoom`, and accepts both only right after `renderingtype_changed`. `Map.svelte` puts them back then, unless they have changed in the meantime. The Chromium of Playwright falls back to raster maps. On a Mac it draws vector maps with `--use-angle=metal --ignore-gpu-blocklist`.
- A shape that is not `clickable` cannot be dragged and gets no mouse events in the real API, so `shape.svelte.ts` turns it on for every handler. `@vis.gl/react-google-maps` does so only for `onClick`.
- `setPath` and `setPaths` put new lists of points in place, which need new listeners. While the visitor drags a shape, Google moves its points one by one, and `watchPoints` makes one report of them, before `onDragEnd`.
- When Google rejects the key, it replaces the methods of its objects with ones that return nothing, and `getPath` even throws. `Map` therefore removes the map and everything in it. What runs in a cleanup has to cope with such objects.
- `@googlemaps/markerclusterer` draws again only when the list of its markers or the zoom changes, not when a marker moves or the map is another one. `MarkerClusterer` therefore takes a marker out and puts it back when it moves, and creates a clusterer for each map. Inside of it `AdvancedMarker` never sets `map` itself.
- To take a marker off the map ends the dragging, so `MarkerClusterer` waits for `gmp-dragend` before it draws again.
- The stand-in does not prove that a change to the map works with the real API. Without a key the API still draws a map, with a watermark and a dialog, which is enough to try markers, windows and dragging.
- Google draws the field of `PlaceAutocomplete` some time after it is on the page. Until then it has no height and `focus()` does nothing, so `PlaceAutocomplete` keeps the plain `<input>` until the field has a height. It never replaces the plain one while the visitor is typing: Chromium selects the text of a field that gets the focus, and the next letter would replace it.
- In the attributes of a custom element Svelte writes names like `includedRegionCodes` in lower case, which Google does not know. `PlaceAutocomplete` therefore sets these options in an effect.
- The field of Google sends its text with a form, but it has no `checkValidity`, keeps its text at `reset`, and causes no `input` event when the visitor empties it with the button. `PlaceAutocomplete` does the last two itself. `gmp-error` has no details and comes for each letter. Without a map it is the only sign of a wrong key.
- A session token of Google works again after `fetchFields`, without a warning, and then Google charges for each request. `useAutocompleteSuggestions` therefore drops it with the choice, and does not look up the text that the page writes into the field after it.
- `onLoad` of `APIProvider` waits for the first library, because `google.maps.importLibrary` is there before classes such as `google.maps.LatLng`.
- For checks with the real field use a key of a Maps Demo Project and few letters. The field sends a request for each letter, and the key allows only a small number of them per day. The tests in `tests/google-places.test.ts` have a stand-in.
- `api.js` of reCAPTCHA only adds a second script with the code, and `ready` stays silent when that one fails. `google-recaptcha/api.ts` watches it and puts a copy in its place at the next call.
- After a token, `grecaptcha.execute` gives neither another one nor a call of the callback until `reset`. Every function throws for a widget whose element is gone, also in a cleanup, so `ReCAPTCHA` remembers itself whether there is a token.
- Google adds the reCAPTCHA challenge to the end of `body` and leaves it there. `removeChallenge` finds it by the name of its iframe, `c-…` for the widget `a-…`.
- `GoogleReCaptchaProvider` draws an invisible widget and calls `execute` with its number, not with the key. `execute` with the key needs `render=KEY` in the URL, which would be a second script on pages that also use `ReCAPTCHA`.
- The public test key of Google works for the checkbox and the invisible type, but it never shows a challenge and is no score key: `execute` with an action gives one token, and after that empty ones. A key that gives a score answers every call, also several at once. To check that, create a test key for `localhost` in Google Cloud and put it into `tests/svelte-5/.env.local`.
- hCaptcha allows one script per page, whatever its URL. `requestSingle` uses the one of the page, and adds its own only when that one fails or takes longer than three seconds. One with `integrity` gets ten seconds and no replacement. Until hCaptcha calls the `onload` of the URL, some time after the `load` event, it works but writes a warning to the console.
- Unless the URL has `recaptchacompat=off`, hCaptcha replaces `window.grecaptcha`, and reCAPTCHA draws no further widgets.
- hCaptcha leaves the promise of `execute` open when a later call, a reset or a removal drops it, so `HCaptcha` rejects it itself. After each callback it settles the latest promise, so the handlers of the page run in a microtask. Otherwise a call that starts in a handler gets the old token. When the `sitekey` is no key, `render` returns nothing and runs no callback.
- The test key of hCaptcha never shows a challenge. To check opening and closing with the real one, use its demo page `https://accounts.hcaptcha.com/demo`, never solve a challenge, and do not copy its key into the repository.
- `window.turnstile` throws when it is asked about a widget that is gone, so `Turnstile` asks only about the widget that it shows. Without `reset`, a second `execute` gives the former token again.
- `turnstile.render` throws for a site key that is empty and accepts one that is wrong, which it reports later with the code `400020`.
- Google allows one `google.accounts.id.initialize` per page, for all buttons and One Tap. `google-oauth/client.ts` therefore collects them for a microtask and calls it once when their settings agree. A part gets settings of another one only when they cannot change it: with the `ux_mode` of another button, its `onSuccess` would never run. A further `initialize` works, but it writes a warning to the console, a button keeps the one it was drawn with, and `cancel` reaches only the last one. That is why One Tap comes after the buttons.
- The answer of Google does not say which button the visitor has used, so `client.ts` notes it in `click_listener`. `select_by` tells One Tap from the buttons.
- `window.google` belongs to Google Maps as well, so look for `google.accounts.id`.
- With `ux_mode="redirect"` the `Origin` of the request to `login_uri` is `null` on `http://localhost`, because Chrome and Firefox hide an HTTPS origin from a page without it. The CSRF check of SvelteKit, which only production builds have, therefore blocks it in `vp preview`.
- `disableAutoSelect` of Google only sets a cookie, which FedCM of Chrome does not read, so `googleLogout` also calls `navigator.credentials.preventSilentAccess`. The next `initialize` with a `state_cookie_domain` copies the state into the cookie of that domain, also when the logout came first.
- When a sign-in comes through FedCM of Chrome, the answer has no client ID, so `client.ts` takes that of the part.
- Google first draws the button itself, and then replaces it with an iframe that is 44 pixels high for every size, has negative margins and a light color scheme. `GoogleLogin` keeps the page still with `flow-root`, and the background transparent with `color-scheme: light`.
- With a made-up client ID the real script draws the buttons and opens the window, but it never gives a credential and shows no One Tap. The stand-in in `tests/google-oauth.test.ts` does both. For checks with the real one create a client ID for `http://localhost` and `http://localhost:4000` in Google Cloud, with yourself as the only test user, and put it into `tests/svelte-5/.env.local`. Chrome signs a visitor in automatically only once in ten minutes, and draws One Tap itself, so neither a script nor a screenshot of the page can reach it.
- Browsers open a window only shortly after a click, so `useGoogleLogin` loads the script ahead of it, and calls Google in the same step when the script is there.
- Every client of `google.accounts.oauth2` leaves a listener on the window, and all of them share one window for the visitor. `useGoogleLogin` therefore keeps its client while the settings are the same. After a change the former client reports `popup_closed` when the new one gets its answer, which `useGoogleLogin` leaves out.
- The options of `useGoogleLogin` can change before the script or the answer of Google arrives. It copies them at the click, asks with them, and gives the answer to their handlers. Otherwise a token can reach a handler that expects a code.
- When the visitor cancels the sign-in, Google sends no answer. The window closes, and `popup_closed` arrives in place of `access_denied`.
- To try `useGoogleLogin` without an account, let Playwright answer `https://accounts.google.com/o/oauth2/v2/auth` with a page that sends `{ params: { id, clientId, type: 'authResult', authResult } }` as text to its opener. The `id` is in `gis_params`, which is Base64.
- Only the first script of the PayPal SDK v6 counts on a page, also when a later one is for the other environment, so `paypal/sdk.ts` refuses the second environment instead of taking payments in the wrong one. The SDK does nothing when `window.paypal` is that of version 5, and the script of version 5 replaces that of version 6. That is why it has a name of its own and `sdk.ts` keeps it.
- All PayPal buttons are a `PaymentButton`, and all of their functions a `createSession`. It makes a session of PayPal for each click. The React library has one, which it destroys when an option changes. That closes PayPal in the middle of a payment, and no callback runs.
- `start` of a PayPal session has to run in the step of the click. Its promise rejects when the order fails, and `onError` of PayPal stays silent then, so `payment-session.svelte.ts` calls it. Firefox reports the promise of the order as uncaught unless it is handled at once.
- A second script of the PayPal SDK v5 with the same name on `window`, also one with the same URL, takes away all buttons of the first and closes an open payment without a call. `paypal/sdk-v5/sdk.ts` therefore gives each set of options a name of its own, and calls `addScript`, because `requestScript` knows only the URL. With a `dataNamespace` of the page each script waits for the former one, because the one that runs last wins.
- `close()` of the buttons, or to remove their element, closes an open payment without a call. `PayPalButtons` therefore draws them anew only when a value has changed, not when the page passes a new object. `updateProps` changes the message without that. It could change the functions as well, but the ones of a payment that is open would get mixed.
- PayPal calls `onInit` some time after the buttons are there, and only that has `disable`. Until then `onClick` refuses the payment.
- For checks with the real PayPal open its window as rarely as possible, because it blocks what it takes for a bot. Most can be checked without a click.
- After a redirect, PayPal takes the answer from the address alone, which stays there. `resumed` keeps it from running again when the component appears again. `hasReturned` is true for payments and saved accounts alike, whatever the address says, so `payment-session.svelte.ts` looks at it: with `vaultSetupToken`, `approval_token_id` or `approval_session_id` it belongs to a saved account, otherwise to a payment.
- `<paypal-pay-later-button>` and `<paypal-credit-button>` are not displayed without a `countryCode`. It comes from the answer to `useEligibleMethods`, which the provider keeps for them. They have no size before, so they do not wait for the viewport, and `PaymentButton` keeps no place free.
- The form for guests opens in the `<paypal-basic-card-container>` around its button, which PayPal disables meanwhile. `cancel()` and `destroy()` close the form without a call and leave the button disabled, so `withoutTraces` enables it and calls `onCancel`.
- In their default colors only the PayPal Credit buttons of version 6 load an image from another host, their white logo.
- The card fields of PayPal are iframes of one session. To destroy one field removes all of them, and a second one of the same type throws, so `PayPalCardFieldsProvider` keeps the elements and only takes them out of the page. A field that comes back starts empty. Other options make a new session, because a field takes over other styles only through `setStylesOverride`, which PayPal does not document. The others need the field of the number: without it one throws outside of any call.
- `submit` of the PayPal card fields never settles when a second one follows, when the session is destroyed, or when the field of the number is out of the page. `PayPalCardFieldsProvider` therefore sends one at a time and ends the waiting itself. During a payment it keeps its session, also when the provider gets other settings.
- `update` of a session of card fields replaces all of its settings, so an empty object removes them. PayPal sends them to its iframe only when the field of the number loads. For an amount like `''`, which a cart can have while it loads, it throws, and in an effect without `try` that takes away the whole page.
- PayPal asks for the access to card fields and to `findEligibleMethods` once per page, for the first client ID. A later one would show the fields for the wrong shop, so `checkAccess` refuses it. Buttons use their own client ID, and a client token replaces the former one.
- `clientId="test"` works with the real PayPal up to closing the window, also with a made-up order, but nobody can pay. Card fields and `findEligibleMethods` refuse it. For an approved payment without an account take the client ID and the orders from the demo server of PayPal, `https://v6-web-sdk-sample-integration-server.fly.dev/paypal-api`, and choose "Pay now as guest" with a card number that PayPal publishes for tests. That works in the Chromium of Playwright. In WebKit and Firefox PayPal refuses it. Never create an account there, and never use a real one. Playwright blocks no windows, so set `window.open = () => null` to see the layer on the page. Card fields need no window, and take payments with the ID of the demo server in all three browsers.
- `loadStripe` of `@stripe/stripe-js` loads the script of Stripe, so the package is an optional peer dependency, and `src/lib/stripe` imports only its types.
- Stripe makes one element of each type in the same `elements`, and `card` and `contactDetails` exclude others too. While one of them is still there, for example in a transition, `StripeElement.svelte` waits. `getElement` throws for a type that Stripe has dropped, such as `shippingAddress`, so it belongs into the `try`.
- `elements.update` throws for a wrong amount, warns for options that it does not know, and ignores `undefined`. `Elements.svelte` therefore sends only what has changed, and keeps a refused value for the next change.
- `getElement(CardElement)` reads `__elementType` of the component. `components.ts` adds it in the binding that the page imports, because a bundler drops a statement of its own.
- Stripe writes an error into the console when an element cannot load and the page does not listen to `loaderror`, so `StripeElement.svelte` adds only the handlers that the page passes.
- `StripeElement.svelte` serves `Elements` and `CheckoutElementsProvider`. Each gives it a `factory`, because the SDK of a Checkout Session has two methods for each element in place of `create` and `getElement`. This SDK has no `off` and cannot be destroyed, so `CheckoutElementsProvider` ignores what a former one reports. Several of them may exist at once.
- `loadActions` of a Checkout Session rejects for some errors and resolves with `type: 'error'` for others.
- When a debit fails after the visitor has left, the Checkout Session stays `complete` and `unpaid`. Only its PaymentIntent tells, with `requires_payment_method`. To see it, pay in euros with `allowed_payment_method_types[0]=sepa_debit` and the test IBAN `AT861904300235473202`.
- Stripe allows one embedded page at a time, also while the first is still loading, so `EmbeddedCheckoutProvider` waits for the former one. When `fetchClientSecret` rejects, Stripe gives a page all the same, which keeps the place until `destroy`, and throws outside of any call. That is why the promise that Stripe gets never settles then. A `null` in the options throws.
- The test page for `CheckoutElementsProvider` allows Adaptive Pricing, so the real Stripe shows its amounts in the currency of the visitor. The embedded page grows after it appears and moves the buttons below it, so a click of Playwright can miss them.
- In Firefox, Stripe throws `can't access property "marginRight"` some time after a payment element is gone. It does so without this library too.
- For checks with the real Stripe use the test key of the examples in its documentation, and only to show the fields. A payment needs a key in test mode, for example that of a sandbox, which `stripe sandbox create` makes without an account for seven days. It allows 1,000 requests in three days, and the package needs few of them. Put the keys into `tests/svelte-5/.env.local`. Never use a live key.
- Calendly ignores the `calendly.prefill` message unless `embed_domain` in the URL is the host of the page around it, and until it has sent `event_type_viewed`. The iframe is therefore created in the browser. The alternative, the values in the URL, would put names and email addresses there. Only `location` and `date` are in it, because the message of Calendly's own script has no fields for them.
- In popups `embed_type` has to be `PopupText` or `PopupWidget`. With `Inline` Calendly does not report the Escape key, which only the iframe gets.
- The `<dialog>` of `PopupModal` stays in the page while it is closed, because only `close()` gives the focus back to the button. Removing the element does not.
- For checks with the real Calendly use its demo page `https://calendly.com/calendly-demo`, and never complete a booking.
- `embed.js` of Cal.com may run once per page too, so `cal/api.ts` uses `requestSingle`. The snippet of Cal.com adds the script with its first call, which `loadCal` therefore makes.
- Cal.com ignores a second inline booking page in the same namespace while the first is in the page, also during a page transition, so `Cal` takes a namespace of its own then. It has no instruction to remove one: emptying the element is enough.
- What a namespace of Cal.com gets as `ui` before `__iframeReady` applies to every later booking page in it, also to that of another component. `Cal` therefore waits for that event. The namespace keeps its origin too, so `Cal` always sends one.
- For checks with the real Cal.com use the public page `rick/get-rick-rolled`, and never complete a booking.
- The components for Typeform make the iframe themselves, with the parameters and messages of Typeform's own library, which has no documentation for them. The messages tell nothing about their sender, so `Form.svelte` compares the window and the origin.
- Typeform reads hidden fields from the query and the fragment alike, ignores the case of their names and takes the first one, that of the query before that of the fragment. `getFormUrl` writes them only into the fragment, behind those of the page. In the query a visitor could overwrite them, or turn on `enable-sandbox`, with which Typeform saves no answers.
- On phones `Widget` shows the form in a `<dialog>` that is visible while it is closed, because an iframe that moves to another element loads again. It has `role="group"` then: Safari on an iPhone ignores `presentation` and announces a dialog. The form comes before the close button in it, so that `showModal` leaves the focus in the form.
- Do not move the focus into a form of Typeform when a popup opens. In Safari Escape does nothing then until the visitor clicks or presses Tab. The `embed-focus` message alone moves the focus only to a text field, so `focus` focuses the iframe first.
- Every form of Typeform apart from `embed-widget` takes the focus when it has loaded, in Chromium and Firefox, also from a field in which the visitor is typing. `disable-auto-focus=true` in the query prevents it. `FormDialog` adds it only when a form opens beside the page by itself, and keeps it while the form is there, because another address loads the form again.
- `Popover` and `Sidetab` show their `<dialog>` with the `open` attribute, because `show()` moves the focus. In a small window the same element becomes modal with `showModal()`: a new one would load the form again.
- After a click on an empty part of a form Typeform does not report Escape, whatever the type of the form. It does so when an element in the form has the focus.
- The effect in `FormDialog` that opens a form by itself reads single values, not the props object. Otherwise a page that spreads new props would start the time again.
- For checks with the real Typeform use its demo form `HLjqXS5W`, always with `enableSandbox`, and send no personal data.
- `createTweet` of X resolves with nothing for a post that does not exist, and never for an ID that is no number, so `Tweet` checks the ID itself. X adds a post to the end of its element and cannot change it, so each one gets a new element. For checks with the real X use the posts `20` and `1628832338187636740`.
- Instagram answers with an empty page to the embed of `/reels/CODE`, of `/NAME/p/CODE` and of `/share/…`, so `getInstagramUrls` always makes `/p/CODE/embed/`, which works for reels too.
- The embed of Instagram is an iframe that sends its height as JSON text, also without `embed.js`, which would tell Instagram the path and query of the page. For a post that is gone it sends no height, and nothing else tells so. Safari and Firefox fire no `load` event when something blocks the address, so `InstagramEmbed` also gives up after ten seconds without one.
- A profile of Instagram first sends the height 0. In Chromium the real one comes only when the iframe is on the screen and visible, so the iframe that waits is transparent and `inert`, and 0 counts as an answer. With `visibility: hidden` the profile never appears.
- The bars around a photo or video of Instagram are 208 pixels high together, and current ones are shown in 4:5. `InstagramEmbed` keeps that place free.
- For checks with the real Instagram use the posts `C3Sk6d2MTjI` (photo), `DgP25HIRQ_z` (reel) and `DhYz_xBjd-P` (gallery) and the profile `nasa`, and only a few times. A page that Instagram leaves empty looks like a post that is gone.
- `react-leaflet` has the Hippocratic License. Use its names, its props and its documentation, and never copy its code.
- Leaflet 1.9 fails on the server, so only `leaflet/load.ts` imports it, with `import()`. The rest takes `L` from the context of `MapContainer`.
- After a build Leaflet does not find the images of its pins. `load.ts` therefore replaces the method that puts the addresses together. It leaves the options alone, so that folders and images of the page come first, also when it sets them later.
- Leaflet calls the handlers of the page in the middle of its own methods, also in an effect. `follow` keeps what they read out of the effect. Otherwise an effect that they change runs for ever.
- `DivOverlay` puts its element into the popup by itself and never calls `setContent`: with it Leaflet takes the content out and puts it back at each `update`, and a field in it loses the focus.
- Popups and tooltips are bound before their marker comes to the map, because child effects run first and `place` is the last effect of `Marker`. A page can therefore open the popup in the `add` event.
- `invalidateSize` and `update` run in the next frame after a change of size. Directly in the `ResizeObserver`, Safari reports an error.
- Leaflet adds classes to the element of the map, which Svelte would remove with each change of `class`. `MapContainer` therefore changes them itself.
- A layer adds itself to the `container` of the context: the map, a group, or an entry of `LayersControl`, which `ControlledLayer` stands in for. The entry remembers whether the former layer was on the map, so that a layer in its place does not undo what the visitor has chosen.
- When the control of `LayersControl` goes, Leaflet leaves a handler on the map that closes the list at a click. This also happens when `collapsed` changes, because the control then comes to the map again. `removeHandler` takes it away.
- In a group Leaflet opens a permanent tooltip only when a layer is there already, and does not move it when the layers change. `Tooltip` binds it again then.
- `SVGOverlay` gives the page an `<svg>` inside of the one that Leaflet moves and sizes. With a single one, a change of `class` or `style` removes what Leaflet has written into them.
- `setStyle` of Leaflet and `setParams` of a WMS layer leave what the page takes away as it was, so `createPath` sends the defaults along, and `WMSTileLayer` deletes the former parameters. The address of the server and its parameters change in one step, because each redraw sends requests.
- `resetStyle` of a `GeoJSON` layer drops what `onEachFeature` has set. `GeoJSON.svelte` therefore calls it only when `style` changes, not for new data.
- Volunteers run the tile server of OpenStreetMap, and its policy does not allow automated use. The tests answer the requests for tiles themselves.
- Before 5.25.6 the server throws for a component with a `bind:` other than `bind:this` on another component, when `esrap` is 1.4.9. Components of the library therefore pass the value and a handler to each other.
- Before 5.57.2 Svelte puts a `<svelte:element>` in place again while it hydrates, so the iframe of `GoogleMapsEmbed` loads twice.
- The app in `tests/svelte-5` needs a recent Svelte, because of SvelteKit 3. To run its tests with an old one, copy it out of the repository and use SvelteKit 2 there. Its pages have types in the markup, `bind:` on components and `<svelte:boundary>`, which Svelte 5.0.0 does not take. The stand-in for PayPal does not observe `disabled`, as the real buttons do, so its tests fail before 5.59.2 although the components work.
- Code written for `@next/third-parties` must keep working after the import is changed: same names, same props, and every attribute it passes through.

## Agent skill

`packages/svelte-third-parties/skills/svelte-third-parties/SKILL.md` ships in the package (`files`). The setup prompt in the READMEs points to it, and `npx skills add oekazuma/svelte-third-parties` finds it by searching the repository. Update it together with the README when a prop, a CSP source or a difference from `@next/third-parties` changes. Its `description` may have at most 1,024 characters, the limit of the Agent Skills specification.

## Releases

Versioning and publishing go through **Changesets**:

1. Add a changeset describing the user-facing change. `vp exec changeset` is an interactive prompt — as an agent, write `.changeset/<short-slug>.md` directly instead. The only published package is `svelte-third-parties`. Write changesets in English. Internal-only changes (tests, CI, example app) need **no** changeset.
2. On merge to `main`, `.github/workflows/release.yml` runs `changesets/action`, which either opens/updates a "Version Packages" PR or, when that PR is merged, runs `vp run release` (`changeset publish`) to publish to npm with provenance.

Do **not** bump versions or edit `CHANGELOG.md` manually. `pnpm-workspace.yaml` sets a `minimumReleaseAge` so new dependency releases are only installed after a cooldown — preserve that field when editing the workspace file.

## CI and workflows

- `ci.yml` runs `lint`, `check` and `test` on every PR. PRs test Chromium only; pushes to `main` test Chromium, Firefox and WebKit.
- The Version Packages pull request is opened with `GITHUB_TOKEN`, which triggers no workflow, so `release.yml` starts `ci.yml` on `changeset-release/main` with `workflow_dispatch`.
- All GitHub Actions are **pinned to a commit SHA** with a `# vX.Y.Z` comment. Local composite actions use the self-repository syntax (`uses: $/.github/workflows/<name>`), not `./`.
- To change the Node or pnpm version, edit the root `package.json` only — not the workflows.

## Tooling notes

- **Vite+** provides Vite, Vitest, Oxlint and Oxfmt. `vite` in the catalog is aliased to `@voidzero-dev/vite-plus-core` and forced on every package via `overrides`. Lint and format config live in the root `vite.config.ts`.
- **Oxfmt** breaks a single-quoted attribute that contains double quotes (`title='a "b"'`). Move such a value to a variable.
- **ESLint** runs only on `*.svelte` / `*.svelte.{ts,js}` for `eslint-plugin-svelte`'s template rules. General JS/TS rules belong in Oxlint.
- Write Svelte 5 with runes. The library supports `svelte ^5.0.0`, so avoid newer syntax such as `{@attach}` (5.29) in `src/lib`.
- `scripts/compile-lowest.js` compiles `dist` with `svelte-lowest`, which is Svelte 5.0.0 and has to equal the lower end of `peerDependencies`. It finds syntax that is too new, but nothing that only goes wrong at run time.
- `vitePreprocess({ script: true })` in the `vite.config.ts` of the library takes the types out of the scripts in `dist`, because Svelte before 5.14.4 fails on them with `esrap` 1.4.9, which a new install gets. It leaves the markup alone, so write no types there, for example in the parameters of a `{#snippet}`.

## Svelte MCP server

The Svelte MCP server provides Svelte 5 / SvelteKit documentation and code validation. Use it when writing Svelte code, or when a task depends on Svelte 5 / SvelteKit behavior you need to confirm.

- `list-sections` returns the documentation sections with their `use_cases`. Use it to find section names.
- `get-documentation` fetches the sections relevant to the task.
- `svelte-autofixer` checks Svelte code you write or change. Re-run it until it returns no issues or suggestions.
- `playground-link` creates a Svelte Playground link. Offer it only for code that was not written to files in the project, and call it only after the user confirms.
