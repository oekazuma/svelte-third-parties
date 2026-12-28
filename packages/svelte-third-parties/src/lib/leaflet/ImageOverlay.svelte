<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack } from 'svelte';
  import { getLeaflet, setOverlay } from './context.js';
  import { followImage, getImageOptions, type ImageProps } from './image.svelte.js';
  import { follow, place } from './layer.svelte.js';

  interface Props extends ImageProps {
    url: string;
    /** The [image](https://leafletjs.com/reference.html#imageoverlay), for `bind:imageOverlay`. */
    imageOverlay?: Leaflet.ImageOverlay;
  }

  let { url, imageOverlay = $bindable(), children, ...props }: Props = $props();

  const { L, map, container, pane } = getLeaflet('ImageOverlay');
  const layer = untrack(() => new L.ImageOverlay(url, props.bounds, getImageOptions(props, pane, !!children)));
  setOverlay(layer);

  followImage(layer, map, () => props);
  follow(
    () => url,
    (url) => void layer.setUrl(url)
  );
  place(layer, container, (exists) => (imageOverlay = exists ? layer : undefined));
</script>

{@render children?.()}
