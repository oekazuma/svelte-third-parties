import { untrack } from 'svelte';
import { useMap } from './context.js';

export type Position = google.maps.LatLng | google.maps.LatLngLiteral;

export interface ShapeEventProps<Event = google.maps.MapMouseEvent> {
  onClick?: (event: Event) => void;
  onDblClick?: (event: Event) => void;
  onContextMenu?: (event: Event) => void;
  onMouseDown?: (event: Event) => void;
  onMouseMove?: (event: Event) => void;
  onMouseUp?: (event: Event) => void;
  onMouseOver?: (event: Event) => void;
  onMouseOut?: (event: Event) => void;
  onDrag?: (event: google.maps.MapMouseEvent) => void;
  onDragStart?: (event: google.maps.MapMouseEvent) => void;
  onDragEnd?: (event: google.maps.MapMouseEvent) => void;
}

const pointerEvents = {
  onClick: 'click',
  onDblClick: 'dblclick',
  // The reference lists only `rightclick` for a circle, but Google sends this to circles too
  onContextMenu: 'contextmenu',
  onMouseDown: 'mousedown',
  onMouseMove: 'mousemove',
  onMouseUp: 'mouseup',
  onMouseOver: 'mouseover',
  onMouseOut: 'mouseout'
};
const dragEvents = { onDrag: 'drag', onDragStart: 'dragstart', onDragEnd: 'dragend' };
const eventTypes: Record<keyof ShapeEventProps, string> = { ...pointerEvents, ...dragEvents };

interface ShapeProps extends ShapeEventProps<never> {
  clickable?: boolean | null;
  draggable?: boolean | null;
  editable?: boolean | null;
}

interface Shape extends google.maps.MVCObject {
  setMap(map: google.maps.Map | null): void;
  setOptions(options: object): void;
}

interface ShapeConfig<S> {
  /** Creates the shape with its geometry. Everything else follows from the props. */
  create: () => S;
  bind: (shape: S | undefined) => void;
  /** The options and handlers that all shapes have. */
  props: () => ShapeProps;
  /** Whether the page wants to know where the visitor moves the shape, which makes `draggable` the default. */
  moves: () => boolean;
  /** The same for a new form and `editable`. */
  edits: () => boolean;
  /** The events of Google for a new geometry. */
  changes?: Record<string, (shape: S) => void>;
}

/** Brings the values of the page and of Google into the same form, whatever the order of the keys is. */
const serialize = (value: unknown): string | undefined =>
  JSON.stringify(value, ['lat', 'lng', 'north', 'south', 'east', 'west']);

export function useShape<S extends Shape>({ create, bind, props, moves, edits, changes = {} }: ShapeConfig<S>) {
  const map = useMap();
  const ready = $derived(!!map.current);

  // Not the variable of the page, which may not be reactive
  let shape = $state.raw<S>();

  $effect(() => {
    if (!ready) return;
    const created = untrack(create);
    const listeners = Object.entries(changes).map(([type, handler]) =>
      created.addListener(type, () => handler(created))
    );
    shape = created;
    bind(created);
    return () => {
      listeners.forEach((listener) => listener.remove());
      created.setMap(null);
      shape = undefined;
      bind(undefined);
    };
  });

  $effect(() => {
    const current = props();
    const hasHandler = (events: object) => Object.keys(events).some((name) => current[name as keyof ShapeProps]);
    const draggable = current.draggable ?? (hasHandler(dragEvents) || moves());
    shape?.setOptions({
      ...Object.fromEntries(Object.entries(current).filter(([name]) => !(name in eventTypes))),
      draggable,
      editable: current.editable ?? edits(),
      // Google does not let the visitor drag a shape either when it is not clickable.
      clickable: current.clickable ?? (draggable || hasHandler(pointerEvents))
    });
  });

  let report: (() => void) | undefined;
  const flush = () => {
    const run = report;
    report = undefined;
    run?.();
  };

  $effect(() => {
    if (!shape) return;
    const target = shape;
    const current = props();
    const listeners = (Object.keys(eventTypes) as (keyof ShapeEventProps)[]).flatMap((name) => {
      const handler = current[name] as ((event: unknown) => void) | undefined;
      if (!handler) return [];
      return target.addListener(eventTypes[name], (event: unknown) => {
        // `onDragEnd` may use what the handler for the points has stored
        flush();
        handler(event);
      });
    });
    return () => listeners.forEach((listener) => listener.remove());
  });

  $effect(() => shape?.setMap(map.current ?? null));

  return {
    /**
     * Applies a prop with a part of the geometry each time its value changes. It skips a value that the shape
     * already has, so that a handler can write the changes of the visitor back to the prop.
     * `watch` runs again after a change, because Google puts new lists of points in place.
     */
    follow<Value>(
      get: () => Value | undefined,
      read: (shape: S) => unknown,
      write: (shape: S, value: Value) => void,
      watch?: (shape: S) => () => void
    ) {
      const value = $derived(serialize(get()));
      $effect(() => {
        const target = shape;
        if (!target) return;
        if (value !== undefined && value !== serialize(read(target))) {
          untrack(() => write(target, JSON.parse(value) as Value));
        }
        return watch?.(target);
      });
    },

    /** Calls the handler once for each move, although Google changes the points of a dragged shape one by one. */
    watchPoints(paths: google.maps.MVCArray<google.maps.LatLng>[], handler: () => void) {
      const listeners = paths.flatMap((path) =>
        ['insert_at', 'remove_at', 'set_at'].map((type) =>
          path.addListener(type, () => {
            if (!report) queueMicrotask(flush);
            report = handler;
          })
        )
      );
      return () => listeners.forEach((listener) => listener.remove());
    }
  };
}
