<script lang="ts">
  import { createPolygon } from './api.js';
  import { decodePath } from './decode-path.js';
  import { useShape, type Position, type ShapeEventProps } from './shape.svelte.js';

  interface Props
    extends Omit<google.maps.PolygonOptions, 'map' | 'paths'>, ShapeEventProps<google.maps.PolyMouseEvent> {
    /** The corners, or a list of paths, where one inside of another makes a hole. The polygon follows each change of the value. */
    paths?: Position[] | Position[][];
    /** The paths at the start. Later changes have no effect. */
    defaultPaths?: Position[] | Position[][];
    /** The paths as [encoded texts](https://developers.google.com/maps/documentation/utilities/polylinealgorithm), in place of `paths`. */
    encodedPaths?: string[];
    /** Lets the visitor drag the polygon and its corners, unless `draggable` or `editable` is `false`. */
    onPathsChanged?: (paths: google.maps.LatLng[][]) => void;
    /** The [polygon](https://developers.google.com/maps/documentation/javascript/reference/polygon#Polygon), for `bind:polygon`. The component uses one of your own when it is there from the start. */
    polygon?: google.maps.Polygon;
  }

  let { paths, defaultPaths, encodedPaths, onPathsChanged, polygon = $bindable(), ...rest }: Props = $props();

  const points = $derived(encodedPaths ? encodedPaths.map(decodePath) : paths);

  const getPaths = (shape: google.maps.Polygon) => shape.getPaths().getArray();
  const getPoints = (shape: google.maps.Polygon) => getPaths(shape).map((path) => [...path.getArray()]);

  const { follow, watchPoints } = useShape({
    create: () => polygon ?? createPolygon({ paths: points ?? defaultPaths ?? [] }),
    bind: (value) => (polygon = value),
    props: () => rest,
    moves: () => !!onPathsChanged,
    edits: () => !!onPathsChanged
  });

  follow(
    () => points && (Array.isArray(points[0]) ? (points as Position[][]) : [points as Position[]]),
    getPoints,
    (shape, value) => shape.setPaths(value),
    (shape) => watchPoints(getPaths(shape), () => onPathsChanged?.(getPoints(shape)))
  );
</script>
