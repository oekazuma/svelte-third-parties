<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack, type Snippet } from 'svelte';
  import { getLeaflet, getPathOptions, setOverlay } from './context.js';
  import { mergeLooks } from './path.svelte.js';
  import { follow, followLayer, place, withoutUndefined, type LayerProps } from './layer.svelte.js';

  interface Props extends Omit<Leaflet.GeoJSONOptions, 'attribution' | 'style'>, LayerProps {
    /** The [GeoJSON](https://geojson.org) object. It may come later, and a new object takes the place of the former one. */
    data?: ConstructorParameters<typeof Leaflet.GeoJSON>[0];
    /** The look of the lines and areas, or a function that returns it for a feature and may read state. */
    style?: Leaflet.PathOptions | Leaflet.StyleFunction;
    /** The look for all of them, which `style` can change. */
    pathOptions?: Leaflet.PathOptions;
    /** A `Popup` and a `Tooltip` in it belong to every feature. */
    children?: Snippet;
    /** The [layer](https://leafletjs.com/reference.html#geojson), for `bind:geoJSON`. */
    geoJSON?: Leaflet.GeoJSON;
  }

  let {
    data,
    style,
    pathOptions,
    attribution,
    eventHandlers,
    children,
    geoJSON = $bindable(),
    ...options
  }: Props = $props();

  const { L, map, container, pane } = getLeaflet('GeoJSON');
  const group = getPathOptions();
  type Feature = Parameters<Leaflet.StyleFunction>[0];
  const getStyle = (feature: Feature) =>
    mergeLooks(group?.(), pathOptions, typeof style === 'function' ? style(feature) : style);

  let shown = untrack(() => data);
  const layer = untrack(
    () =>
      new L.GeoJSON(
        data,
        withoutUndefined<Leaflet.GeoJSONOptions>({ pane }, { ...options, attribution, style: getStyle })
      )
  );
  setOverlay(layer);

  followLayer(layer, map, () => ({ eventHandlers, attribution }));
  follow(
    () => data,
    (data) => {
      if (data === shown) return;
      shown = data;
      layer.clearLayers();
      if (data) layer.addData(data as Parameters<Leaflet.GeoJSON['addData']>[0]);
    }
  );

  const current = $derived(data);
  let styled: Props['data'];
  // Not with `follow`, so that what the function for the style reads counts too
  $effect(() => {
    const isNew = current !== styled;
    styled = current;
    // New features have their style already, and `onEachFeature` may have changed it
    if (isNew) {
      layer.eachLayer((part) => {
        // Leaflet does not ask for the look of a pin either
        if ('setStyle' in part) getStyle((part as Leaflet.GeoJSON).feature as Feature);
      });
    } else layer.resetStyle();
  });
  place(layer, container, (exists) => (geoJSON = exists ? layer : undefined));
</script>

{@render children?.()}
