<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { followContent, place } from './layer.svelte.js';
  import { createPath, type PathProps } from './path.svelte.js';

  interface Props extends PathProps, Omit<Leaflet.PolylineOptions, 'attribution'> {
    /** The points of the line, or a list of lines. */
    positions: Leaflet.LatLngExpression[] | Leaflet.LatLngExpression[][];
    /** The [polyline](https://leafletjs.com/reference.html#polyline), for `bind:polyline`. */
    polyline?: Leaflet.Polyline;
  }

  let { positions, polyline = $bindable(), children, ...options }: Props = $props();

  const { layer, container } = createPath(
    'Polyline',
    (L, options) => new L.Polyline(positions, options),
    () => options
  );
  followContent(
    () => positions,
    (positions) => void layer.setLatLngs(positions)
  );
  place(layer, container, (exists) => (polyline = exists ? layer : undefined));
</script>

{@render children?.()}
