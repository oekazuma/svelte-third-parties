<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { followContent, place } from './layer.svelte.js';
  import { createPath, type PathProps } from './path.svelte.js';

  interface Props extends PathProps {
    /** Two opposite corners. */
    bounds: Leaflet.LatLngBoundsExpression;
    /** The [rectangle](https://leafletjs.com/reference.html#rectangle), for `bind:rectangle`. */
    rectangle?: Leaflet.Rectangle;
  }

  let { bounds, rectangle = $bindable(), children, ...options }: Props = $props();

  const { layer, container } = createPath(
    'Rectangle',
    (L, options) => new L.Rectangle(bounds, options),
    () => options
  );
  followContent(
    () => bounds,
    (bounds) => void layer.setBounds(bounds)
  );
  place(layer, container, (exists) => (rectangle = exists ? layer : undefined));
</script>

{@render children?.()}
