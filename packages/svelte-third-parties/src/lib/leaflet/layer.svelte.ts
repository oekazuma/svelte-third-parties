import type { Control, Evented, Layer, LayerGroup, LeafletEventHandlerFnMap, Map } from 'leaflet';
import { untrack } from 'svelte';
import type { Container } from './context.js';

export interface LayerProps {
  /** Handlers for the [events of Leaflet](https://leafletjs.com/reference.html), by their names. */
  eventHandlers?: LeafletEventHandlerFnMap;
  /** Text for the attribution of the map, as HTML. */
  attribution?: string;
}

/**
 * Puts options together, the later ones first, without those that a page sets to `undefined`. They would take the place of
 * the defaults of Leaflet.
 */
export const withoutUndefined = <Options extends object>(...given: (Options | undefined)[]) =>
  Object.fromEntries(
    given.flatMap((options) => Object.entries(options ?? {}).filter(([, value]) => value !== undefined))
  ) as Options;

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
  // `$derived` compares it: every prop counts as changed when a page spreads an object and replaces it
  const value = $derived(get());
  $effect(() => {
    const current = value;
    return untrack(() => apply(current));
  });
}

/** Applies a value each time its content changes, also when the page changes an array in place or passes an equal one. */
export function followContent<Value>(get: () => Value, apply: (value: Value) => void) {
  follow(
    () => JSON.stringify(get()),
    () => apply(get())
  );
}

/** Follows the props that tiles, images and videos have in common. */
export function followLook(
  layer: { setOpacity(opacity: number): unknown; setZIndex(zIndex: number): unknown },
  props: () => { opacity?: number; zIndex?: number }
) {
  follow(
    () => props().opacity ?? 1,
    (opacity) => void layer.setOpacity(opacity)
  );
  follow(
    () => props().zIndex ?? 1,
    (zIndex) => void layer.setZIndex(zIndex)
  );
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

/** Adds the layer or the control until the component goes away. It comes last, so that the layer is complete. */
export function place(part: Layer | Control, container: Container, bind?: (exists: boolean) => void) {
  $effect(() =>
    untrack(() => {
      part.addTo(container as Map & LayerGroup);
      bind?.(true);
      return () => {
        if ('removeFrom' in part) part.removeFrom(container as Map & LayerGroup);
        else part.remove();
        bind?.(false);
      };
    })
  );
}
