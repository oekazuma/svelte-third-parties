<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack } from 'svelte';
  import { getLeaflet } from './context.js';
  import { follow, followLayer, followLook, place, withoutUndefined, type LayerProps } from './layer.svelte.js';

  interface Props extends Omit<Leaflet.TileLayerOptions, 'attribution'>, LayerProps {
    /** The [address of the tiles](https://leafletjs.com/reference.html#tilelayer) with placeholders such as `{z}`. */
    url: string;
    /** The [layer](https://leafletjs.com/reference.html#tilelayer), for `bind:tileLayer`. */
    tileLayer?: Leaflet.TileLayer;
  }

  let { url, opacity, zIndex, attribution, eventHandlers, tileLayer = $bindable(), ...options }: Props = $props();

  const { L, map, container, pane } = getLeaflet('TileLayer');
  const layer = untrack(
    () =>
      new L.TileLayer(
        url,
        withoutUndefined<Leaflet.TileLayerOptions>({ pane }, { ...options, opacity, zIndex, attribution })
      )
  );

  followLayer(layer, map, () => ({ eventHandlers, attribution }));
  follow(
    () => url,
    (url) => void layer.setUrl(url)
  );
  followLook(layer, () => ({ opacity, zIndex }));
  place(layer, container, (exists) => (tileLayer = exists ? layer : undefined));
</script>
