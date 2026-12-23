<script lang="ts">
  import { createPolyline } from './api.js';
  import { decodePath } from './decode-path.js';
  import { useShape, type Position, type ShapeEventProps } from './shape.svelte.js';

  interface Props
    extends Omit<google.maps.PolylineOptions, 'map' | 'path'>, ShapeEventProps<google.maps.PolyMouseEvent> {
    /** The points of the line, which follows each change of the value. */
    path?: Position[];
    /** The points at the start. Later changes have no effect. */
    defaultPath?: Position[];
    /** The points as an [encoded text](https://developers.google.com/maps/documentation/utilities/polylinealgorithm), such as the Routes API returns, in place of `path`. */
    encodedPath?: string;
    /** Lets the visitor drag the line and its points, unless `draggable` or `editable` is `false`. */
    onPathChanged?: (path: google.maps.LatLng[]) => void;
    /** The [line](https://developers.google.com/maps/documentation/javascript/reference/polygon#Polyline), for `bind:polyline`. The component uses one of your own when it is there from the start. */
    polyline?: google.maps.Polyline;
  }

  let { path, defaultPath, encodedPath, onPathChanged, polyline = $bindable(), ...rest }: Props = $props();

  const points = $derived(typeof encodedPath === 'string' ? decodePath(encodedPath) : path);

  const { follow, watchPoints } = useShape({
    create: () => polyline ?? createPolyline({ path: points ?? defaultPath ?? [] }),
    bind: (value) => (polyline = value),
    props: () => rest,
    moves: () => !!onPathChanged,
    edits: () => !!onPathChanged
  });

  follow(
    () => points,
    (shape) => shape.getPath().getArray(),
    (shape, value) => shape.setPath(value),
    (shape) => watchPoints([shape.getPath()], () => onPathChanged?.([...shape.getPath().getArray()]))
  );
</script>
