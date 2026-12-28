<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack } from 'svelte';
  import { getLeaflet } from './context.js';
  import { follow, followLayer, place, withoutUndefined, type LayerProps } from './layer.svelte.js';

  interface Props extends Omit<Leaflet.TileLayerOptions, 'attribution'>, LayerProps {
    /** The [address of the tiles](https://leafletjs.com/reference.html#tilelayer) with placeholders such as `{z}`. */
    url: string;
    /** The [layer](https://leafletjs.com/reference.html#tilelayer), for `bind:tileLayer`. */
    tileLayer?: Leaflet.TileLayer;
  }

  let {
    url,
    opacity = 1,
    zIndex = 1,
    attribution,
    eventHandlers,
    tileLayer = $bindable(),
    ...options
  }: Props = $props();

  const { L, map } = getLeaflet('TileLayer');
  const layer = untrack(() => new L.TileLayer(url, withoutUndefined({ ...options, opacity, zIndex, attribution })));

  followLayer(layer, map, () => ({ eventHandlers, attribution }));
  follow(
    () => url,
    (url) => void layer.setUrl(url)
  );
  follow(
    () => opacity,
    (opacity) => void layer.setOpacity(opacity)
  );
  follow(
    () => zIndex,
    (zIndex) => void layer.setZIndex(zIndex)
  );
  place(layer, map, (exists) => (tileLayer = exists ? layer : undefined));
</script>
