<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack } from 'svelte';
  import { getLeaflet } from './context.js';
  import { followContent, followLayer, followLook, place, withoutUndefined, type LayerProps } from './layer.svelte.js';

  interface Props extends Omit<Leaflet.WMSOptions, 'attribution' | 'crs'>, LayerProps {
    /** The address of the [WMS](https://leafletjs.com/reference.html#tilelayer-wms) server. */
    url: string;
    /** Further parameters for the server, such as `time`. */
    params?: Partial<Leaflet.WMSParams> & Record<string, unknown>;
    /** A [coordinate system](https://leafletjs.com/reference.html#crs), or the name of one in `L.CRS`, such as `EPSG4326`. */
    crs?: Leaflet.CRS | keyof typeof Leaflet.CRS;
    /** The [layer](https://leafletjs.com/reference.html#tilelayer-wms), for `bind:wmsTileLayer`. */
    wmsTileLayer?: Leaflet.TileLayer.WMS;
  }

  let {
    url,
    params,
    layers,
    styles,
    format,
    transparent,
    crs,
    opacity,
    zIndex,
    attribution,
    eventHandlers,
    wmsTileLayer = $bindable(),
    ...options
  }: Props = $props();

  const { L, map, container, pane } = getLeaflet('WMSTileLayer');
  const getParams = () => withoutUndefined<object>({ layers, styles, format, transparent }, params);
  const layer = untrack(
    () =>
      new L.TileLayer.WMS(
        url,
        withoutUndefined<Leaflet.WMSOptions>(
          { pane },
          { ...options, opacity, zIndex, attribution, crs: typeof crs === 'string' ? L.CRS[crs] : crs }
        )
      )
  );

  followLayer(layer, map, () => ({ eventHandlers, attribution }));
  const defaults = { ...layer.wmsParams };
  let former: object = {};
  followContent(
    () => ({ url, params: getParams() }),
    ({ url, params }) => {
      // Without a request, so that a new server never gets the parameters for the former one
      layer.setUrl(url, true);
      // Leaflet only adds parameters
      for (const name of Object.keys(former)) delete layer.wmsParams[name as keyof Leaflet.WMSParams];
      former = params;
      layer.setParams({ ...defaults, ...params });
    }
  );
  followLook(layer, () => ({ opacity, zIndex }));
  place(layer, container, (exists) => (wmsTileLayer = exists ? layer : undefined));
</script>
