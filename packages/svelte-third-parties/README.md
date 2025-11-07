# Svelte Third Parties

`svelte-third-parties` is a collection of components and utilities that can be used to efficiently load third-party libraries into your Svelte application.

This is the Svelte 5 version of Next.js's [@next/third-parties](https://github.com/vercel/next.js/tree/canary/packages/third-parties) package.

## Installation

```bash
npm install svelte-third-parties
# or
pnpm add svelte-third-parties
# or
yarn add svelte-third-parties
```

## Google Third-Parties

All supported third-party libraries from Google can be imported from `svelte-third-parties`.

### Google Tag Manager

The `GoogleTagManager` component can be used to instantiate a [Google Tag Manager](https://developers.google.com/tag-platform/tag-manager) container to your page.

```svelte
<script>
  import { GoogleTagManager } from 'svelte-third-parties';
</script>

<GoogleTagManager gtmId="GTM-XYZ" />
```

#### Sending Events

The `sendGTMEvent` function can be used to track user interactions on your page by sending events using the `dataLayer` object.

```svelte
<script>
  import { GoogleTagManager, sendGTMEvent } from 'svelte-third-parties';

  function handleClick() {
    sendGTMEvent({ event: 'buttonClicked', value: 'xyz' });
  }
</script>

<GoogleTagManager gtmId="GTM-XYZ" />

<button onclick={handleClick}>Send Event</button>
```

#### Options

| Name            | Type     | Description                                                                                  |
| --------------- | -------- | -------------------------------------------------------------------------------------------- |
| `gtmId`         | Required | Your GTM container ID. Usually starts with `GTM-`.                                            |
| `gtmScriptUrl`  | Optional | Custom GTM script URL. Defaults to `https://www.googletagmanager.com/gtm.js`.                |
| `dataLayerName` | Optional | Name of the data layer. Defaults to `dataLayer`.                                             |
| `auth`          | Optional | Authentication parameter for GTM environments.                                                |
| `preview`       | Optional | Preview parameter for GTM environments.                                                       |
| `dataLayer`     | Optional | Data layer object to be pushed to the GTM container.                                         |
| `nonce`         | Optional | A nonce for Content Security Policy.                                                          |

### Google Analytics

The `GoogleAnalytics` component can be used to include [Google Analytics 4](https://developers.google.com/analytics/devguides/collection/ga4) to your page via the Google tag (`gtag.js`).

```svelte
<script>
  import { GoogleAnalytics } from 'svelte-third-parties';
</script>

<GoogleAnalytics gaId="G-XYZ" />
```

#### Sending Events

The `sendGAEvent` function can be used to measure user interactions by sending events using the `dataLayer` object.

```svelte
<script>
  import { GoogleAnalytics, sendGAEvent } from 'svelte-third-parties';

  function handleClick() {
    sendGAEvent({ event: 'buttonClicked', value: 'xyz' });
  }
</script>

<GoogleAnalytics gaId="G-XYZ" />

<button onclick={handleClick}>Send Event</button>
```

#### Options

| Name            | Type     | Description                                                                                            |
| --------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| `gaId`          | Required | Your [measurement ID](https://support.google.com/analytics/answer/12270356). Usually starts with `G-`. |
| `dataLayerName` | Optional | Name of the data layer. Defaults to `dataLayer`.                                                       |
| `debugMode`     | Optional | Enable debug mode. Defaults to `false`.                                                                |
| `nonce`         | Optional | A nonce for Content Security Policy.                                                                   |

### YouTube Embed

The `YouTubeEmbed` component can be used to load and display a YouTube embed. This component loads faster by using [`lite-youtube-embed`](https://github.com/paulirish/lite-youtube-embed) under the hood.

```svelte
<script>
  import { YouTubeEmbed } from 'svelte-third-parties';
</script>

<YouTubeEmbed videoid="ogfYd705cRs" height={400} />
```

#### Options

| Name        | Type     | Description                                                                                                                                                                                                  |
| ----------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `videoid`   | Required | YouTube video id.                                                                                                                                                                                            |
| `width`     | Optional | Width of the video container. Defaults to `auto`                                                                                                                                                             |
| `height`    | Optional | Height of the video container. Defaults to `auto`                                                                                                                                                            |
| `playlabel` | Optional | A visually hidden label for the play button for accessibility.                                                                                                                                               |
| `params`    | Optional | The video player params defined [here](https://developers.google.com/youtube/player_parameters#Parameters). <br/> Params are passed as a query param string. <br/> Eg: `params="controls=0&start=10&end=30"` |
| `style`     | Optional | Used to apply styles to the video container.                                                                                                                                                                 |

### Google Maps Embed

The `GoogleMapsEmbed` component can be used to add a [Google Maps Embed](https://developers.google.com/maps/documentation/embed/embedding-map) to your page. By default, it uses the `loading` attribute to lazy-load the embed below the fold.

```svelte
<script>
  import { GoogleMapsEmbed } from 'svelte-third-parties';
</script>

<GoogleMapsEmbed
  apiKey="XYZ"
  height={200}
  width="100%"
  mode="place"
  q="Brooklyn+Bridge,New+York,NY"
/>
```

#### Options

| Name              | Type     | Description                                                                                         |
| ----------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `apiKey`          | Required | Your api key.                                                                                       |
| `mode`            | Required | [Map mode](https://developers.google.com/maps/documentation/embed/embedding-map#choosing_map_modes) |
| `height`          | Optional | Height of the embed. Defaults to `auto`.                                                            |
| `width`           | Optional | Width of the embed. Defaults to `auto`.                                                             |
| `style`           | Optional | Pass styles to the iframe.                                                                          |
| `allowfullscreen` | Optional | Property to allow certain map parts to go full screen.                                              |
| `loading`         | Optional | Defaults to lazy. Consider changing if you know your embed will be above the fold.                  |
| `q`               | Optional | Defines map marker location. _This may be required depending on the map mode_.                      |
| `center`          | Optional | Defines the center of the map view.                                                                 |
| `zoom`            | Optional | Sets initial zoom level of the map.                                                                 |
| `maptype`         | Optional | Defines type of map tiles to load.                                                                  |
| `language`        | Optional | Defines the language to use for UI elements and for the display of labels on map tiles.             |
| `region`          | Optional | Defines the appropriate borders and labels to display, based on geo-political sensitivities.        |

## Examples

### Using in a SvelteKit Layout

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { GoogleAnalytics, GoogleTagManager } from 'svelte-third-parties';
</script>

<GoogleTagManager gtmId="GTM-XYZ" />
<GoogleAnalytics gaId="G-XYZ" />

<slot />
```

### Using in a specific page

```svelte
<!-- src/routes/+page.svelte -->
<script>
  import { YouTubeEmbed, GoogleMapsEmbed } from 'svelte-third-parties';
</script>

<h1>My Page</h1>

<YouTubeEmbed videoid="ogfYd705cRs" height={400} />

<GoogleMapsEmbed
  apiKey="YOUR_API_KEY"
  height={400}
  width="100%"
  mode="place"
  q="Space+Needle,Seattle+WA"
/>
```

## TypeScript Support

All components and utilities are fully typed. You can import types from the package:

```typescript
import type { GAParams, GTMParams, YouTubeEmbedProps, GoogleMapsEmbedProps } from 'svelte-third-parties';
```

## License

MIT

## Credits

This package is inspired by and based on [@next/third-parties](https://github.com/vercel/next.js/tree/canary/packages/third-parties) from the Next.js team.
