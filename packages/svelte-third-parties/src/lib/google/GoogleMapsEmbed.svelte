<script lang="ts">
  import type { HTMLIframeAttributes } from 'svelte/elements';
  import { cssSize } from './css-size.js';
  import { mapsEmbedUrl, type MapsEmbedParams } from './maps-url.js';

  interface Props extends MapsEmbedParams {
    id?: string;
    class?: HTMLIframeAttributes['class'];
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
    id,
    class: className,
    title = 'Google Maps',
    loading = 'lazy',
    allowfullscreen = true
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

<!-- No spread attributes: Svelte would render inline `onload` handlers for them, which a strict CSP blocks. -->
<!-- referrerpolicy: API key restrictions need the referrer even when the page itself sends none. -->
<iframe
  {id}
  class={className}
  {title}
  {loading}
  {allowfullscreen}
  referrerpolicy="strict-origin-when-cross-origin"
  {src}
  style="border: 0; {style}"
  style:width={cssSize(width)}
  style:height={cssSize(height)}
></iframe>
