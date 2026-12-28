import type { Control, Evented, Layer, LeafletEventHandlerFnMap, Map } from 'leaflet';
import { untrack } from 'svelte';

export interface LayerProps {
  /** Handlers for the [events of Leaflet](https://leafletjs.com/reference.html), by their names. */
  eventHandlers?: LeafletEventHandlerFnMap;
  /** Text for the attribution of the map, as HTML. */
  attribution?: string;
}

/** Without the props that a page sets to `undefined`, which would take the place of the defaults of Leaflet. */
export const withoutUndefined = <Props extends object>(props: Props) =>
  Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)) as Props;

/** Adds the handlers until the function that it returns is called. */
export function listen(target: Evented, handlers: LeafletEventHandlerFnMap = {}): () => void {
  const given = withoutUndefined(handlers);
  target.on(given);
  return () => {
    target.off(given);
  };
}

/**
 * Applies a value each time it changes. Leaflet calls the handlers of the page meanwhile, and what they read must not make
 * the effect run again.
 */
export function follow<Value>(get: () => Value, apply: (value: Value) => void | (() => void)) {
  $effect(() => {
    const value = get();
    return untrack(() => apply(value));
  });
}

/** Follows the props that every layer has. It comes before the layer is added, so that the page gets the `add` event. */
export function followLayer(layer: Layer, map: Map, props: () => LayerProps) {
  follow(
    () => props().eventHandlers,
    (handlers) => listen(layer, handlers)
  );
  follow(
    () => props().attribution,
    (attribution) => {
      const former = layer.options.attribution;
      if (attribution === former) return;
      layer.options.attribution = attribution;
      if (!map.hasLayer(layer)) return;
      map.attributionControl?.removeAttribution(former ?? '');
      map.attributionControl?.addAttribution(attribution ?? '');
    }
  );
}

/** Adds the layer or the control to the map until the component goes away. It comes last, so that the layer is complete. */
export function place(part: Layer | Control, map: Map, bind?: (exists: boolean) => void) {
  $effect(() =>
    untrack(() => {
      part.addTo(map);
      bind?.(true);
      return () => {
        part.remove();
        bind?.(false);
      };
    })
  );
}
