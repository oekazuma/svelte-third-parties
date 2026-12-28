<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { follow, followContent, place } from './layer.svelte.js';
  import { createPath, type PathProps } from './path.svelte.js';

  interface Props extends PathProps {
    center: Leaflet.LatLngExpression;
    /** In pixels, whatever the zoom. */
    radius: number;
    /** The [circle](https://leafletjs.com/reference.html#circlemarker), for `bind:circleMarker`. */
    circleMarker?: Leaflet.CircleMarker;
  }

  let { center, radius, circleMarker = $bindable(), children, ...options }: Props = $props();

  const { layer, container } = createPath(
    'CircleMarker',
    (L, options) => new L.CircleMarker(center, { ...options, radius }),
    () => options
  );
  followContent(
    () => center,
    (center) => {
      // So that a page which writes the center back does not get another event
      if (!layer.getLatLng().equals(center)) layer.setLatLng(center);
    }
  );
  follow(
    () => radius,
    (radius) => void layer.setRadius(radius)
  );
  place(layer, container, (exists) => (circleMarker = exists ? layer : undefined));
</script>

{@render children?.()}
