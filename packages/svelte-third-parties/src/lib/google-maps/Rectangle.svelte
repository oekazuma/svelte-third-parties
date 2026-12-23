<script lang="ts">
  import { createRectangle } from './api.js';
  import { useShape, type ShapeEventProps } from './shape.svelte.js';

  type Bounds = google.maps.LatLngBounds | google.maps.LatLngBoundsLiteral;

  interface Props extends Omit<google.maps.RectangleOptions, 'map' | 'bounds'>, ShapeEventProps {
    /** The rectangle moves there each time the value changes. */
    bounds?: Bounds;
    /** Where the rectangle starts. Later changes have no effect. */
    defaultBounds?: Bounds;
    /** Lets the visitor drag the rectangle and change its size, unless `draggable` or `editable` is `false`. */
    onBoundsChanged?: (bounds: google.maps.LatLngBounds | null) => void;
    /** The [rectangle](https://developers.google.com/maps/documentation/javascript/reference/polygon#Rectangle), for `bind:rectangle`. */
    rectangle?: google.maps.Rectangle;
  }

  let { bounds, defaultBounds, onBoundsChanged, rectangle = $bindable(), ...rest }: Props = $props();

  const { follow } = useShape({
    create: () => rectangle ?? createRectangle({ bounds: bounds ?? defaultBounds }),
    bind: (value) => (rectangle = value),
    props: () => rest,
    moves: () => !!onBoundsChanged,
    edits: () => !!onBoundsChanged,
    changes: { bounds_changed: (shape) => onBoundsChanged?.(shape.getBounds()) }
  });

  follow(
    () => bounds,
    (shape) => shape.getBounds(),
    (shape, value) => shape.setBounds(value)
  );
</script>
