<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack } from 'svelte';
  import { getLeaflet, setOverlay } from './context.js';
  import { followImage, getImageOptions, type ImageProps } from './image.svelte.js';
  import { follow, listen, place } from './layer.svelte.js';

  interface Props extends ImageProps, Omit<Leaflet.VideoOverlayOptions, 'attribution'> {
    /** The address, a list with the addresses of several formats, or a `<video>` element. Only an address can change. */
    url: string | string[] | HTMLVideoElement;
    /** Plays the video or stops it. Browsers start a video only when it is `muted` or after a click. */
    play?: boolean;
    /** The [video](https://leafletjs.com/reference.html#videooverlay), for `bind:videoOverlay`. */
    videoOverlay?: Leaflet.VideoOverlay;
  }

  let { url, play, videoOverlay = $bindable(), children, ...props }: Props = $props();

  const { L, map, container, pane } = getLeaflet('VideoOverlay');
  const layer = untrack(() => new L.VideoOverlay(url, props.bounds, getImageOptions(props, pane, !!children)));
  setOverlay(layer);

  let shown = untrack(() => url);
  followImage(layer, map, () => props);
  follow(
    () => url,
    (url) => {
      if (url !== shown && typeof url === 'string') layer.setUrl(url);
      shown = url;
    }
  );
  const playOrPause = () => {
    // Leaflet makes the element when the layer comes to the map, which `LayersControl` can do later
    const video = layer.getElement();
    if (!video || play === undefined) return;
    // The browser refuses a video with sound until the visitor has clicked, which `play` cannot change
    if (play) video.play().catch(() => {});
    else video.pause();
  };
  $effect(() => listen(layer, { add: playOrPause }));
  follow(() => `${play} ${url}`, playOrPause);
  place(layer, container, (exists) => (videoOverlay = exists ? layer : undefined));
</script>

{@render children?.()}
