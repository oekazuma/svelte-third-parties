<script lang="ts">
  import type { HTMLIframeAttributes } from 'svelte/elements';
  import { withSizes } from '../css-size.js';
  import { mapsEmbedUrl, type MapsEmbedParams } from './maps-url.js';

  interface Props extends MapsEmbedParams, Omit<HTMLIframeAttributes, keyof MapsEmbedParams | 'src' | 'srcdoc'> {
    /** Accessible name of the iframe. Defaults to `Google Maps`. */
    title?: string;
    /** Defaults to `lazy`. Use `eager` when the map is above the fold. */
    loading?: 'eager' | 'lazy';
    /** Defaults to `true`. */
    allowfullscreen?: boolean;
    /** A number is used as pixels, a string such as `100%` as is. */
    width?: number | string;
    /** A number is used as pixels, a string such as `100%` as is. */
    height?: number | string;
    style?: string;
  }

  let {
    apiKey,
    mode,
    q,
    center,
    zoom,
    maptype,
    language,
    region,
    origin,
    destination,
    waypoints,
    travelMode,
    avoid,
    units,
    location,
    pano,
    heading,
    pitch,
    fov,
    width,
    height,
    style = '',
    title = 'Google Maps',
    loading = 'lazy',
    allowfullscreen = true,
    ...rest
  }: Props = $props();

  const src = $derived(
    mapsEmbedUrl({
      apiKey,
      mode,
      q,
      center,
      zoom,
      maptype,
      language,
      region,
      origin,
      destination,
      waypoints,
      travelMode,
      avoid,
      units,
      location,
      pano,
      heading,
      pitch,
      fov
    })
  );
</script>

<!-- svelte:element: for an <iframe> with spread attributes Svelte renders inline `onload` handlers, which a strict CSP blocks. -->
<!-- referrerpolicy: API key restrictions need the referrer even when the page itself sends none. -->
<!-- srcdoc: a spread object can carry it past the types, and the browser would show it instead of `src`. -->
<svelte:element
  this={"iframe"}
  referrerpolicy="strict-origin-when-cross-origin"
  {...rest}
  {title}
  {loading}
  {allowfullscreen}
  {src}
  srcdoc={undefined}
  style={withSizes(`border: 0; ${style}`, { width, height })}
></svelte:element>
