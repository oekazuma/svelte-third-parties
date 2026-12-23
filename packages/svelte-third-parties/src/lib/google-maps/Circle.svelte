<script lang="ts">
  import { createCircle } from './api.js';
  import { useShape, type Position, type ShapeEventProps } from './shape.svelte.js';

  interface Props extends Omit<google.maps.CircleOptions, 'map' | 'center' | 'radius'>, ShapeEventProps {
    /** The circle moves there each time the value changes. */
    center?: Position;
    /** In meters. */
    radius?: number;
    /** Where the circle starts. Later changes have no effect. */
    defaultCenter?: Position;
    defaultRadius?: number;
    /** Lets the visitor drag the circle, unless `draggable` is `false`. */
    onCenterChanged?: (center: google.maps.LatLng | null) => void;
    /** Lets the visitor change the size and move the center, unless `editable` is `false`. */
    onRadiusChanged?: (radius: number) => void;
    /** The [circle](https://developers.google.com/maps/documentation/javascript/reference/polygon#Circle), for `bind:circle`. */
    circle?: google.maps.Circle;
  }

  let {
    center,
    radius,
    defaultCenter,
    defaultRadius,
    onCenterChanged,
    onRadiusChanged,
    circle = $bindable(),
    ...rest
  }: Props = $props();

  const { follow } = useShape({
    create: () => circle ?? createCircle({ center: center ?? defaultCenter, radius: radius ?? defaultRadius }),
    bind: (value) => (circle = value),
    props: () => rest,
    moves: () => !!onCenterChanged,
    edits: () => !!onRadiusChanged,
    changes: {
      center_changed: (shape) => onCenterChanged?.(shape.getCenter()),
      radius_changed: (shape) => onRadiusChanged?.(shape.getRadius())
    }
  });

  follow(
    () => center,
    (shape) => shape.getCenter(),
    (shape, value) => shape.setCenter(value)
  );
  follow(
    () => radius,
    (shape) => shape.getRadius(),
    (shape, value) => shape.setRadius(value)
  );
</script>
