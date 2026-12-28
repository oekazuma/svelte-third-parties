<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { follow, followContent, place } from './layer.svelte.js';
  import { createPath, type PathProps } from './path.svelte.js';

  interface Props extends PathProps {
    center: Leaflet.LatLngExpression;
    /** In meters. */
    radius: number;
    /** The [circle](https://leafletjs.com/reference.html#circle), for `bind:circle`. */
    circle?: Leaflet.Circle;
  }

  let { center, radius, circle = $bindable(), children, ...options }: Props = $props();

  const { layer, container } = createPath(
    'Circle',
    (L, options) => new L.Circle(center, { ...options, radius }),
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
  place(layer, container, (exists) => (circle = exists ? layer : undefined));
</script>

{@render children?.()}
