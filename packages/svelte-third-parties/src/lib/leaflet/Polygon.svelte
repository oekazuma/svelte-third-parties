<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { followContent, place } from './layer.svelte.js';
  import { createPath, type PathProps } from './path.svelte.js';

  interface Props extends PathProps, Omit<Leaflet.PolylineOptions, 'attribution'> {
    /** The corners of the area, a list with its outline and its holes, or a list of areas. */
    positions: Leaflet.LatLngExpression[] | Leaflet.LatLngExpression[][] | Leaflet.LatLngExpression[][][];
    /** The [polygon](https://leafletjs.com/reference.html#polygon), for `bind:polygon`. */
    polygon?: Leaflet.Polygon;
  }

  let { positions, polygon = $bindable(), children, ...options }: Props = $props();

  const { layer, container } = createPath(
    'Polygon',
    (L, options) => new L.Polygon(positions, options),
    () => options
  );
  followContent(
    () => positions,
    (positions) => void layer.setLatLngs(positions)
  );
  place(layer, container, (exists) => (polygon = exists ? layer : undefined));
</script>

{@render children?.()}
