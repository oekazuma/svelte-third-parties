import type * as Leaflet from 'leaflet';
import { getContext, onMount, setContext } from 'svelte';
import { listen } from './layer.svelte.js';

/** `MapContainer` renders its children only when both exist. */
interface LeafletContext {
  readonly L: typeof Leaflet;
  readonly map: Leaflet.Map;
}

const LEAFLET = Symbol('leaflet');
const OVERLAY = Symbol('leaflet-overlay');

export function setLeaflet(context: LeafletContext) {
  setContext(LEAFLET, context);
  // A map can be in the popup of a marker of another map
  setContext(OVERLAY, undefined);
}

export function getLeaflet(name: string): LeafletContext {
  const context = getContext<LeafletContext | undefined>(LEAFLET);
  if (!context) throw new Error(`svelte-third-parties: ${name} has to be inside of MapContainer`);
  return context;
}

/** The layer to which the popups and tooltips inside of a component belong. */
export const setOverlay = (layer: Leaflet.Layer) => setContext(OVERLAY, layer);
export const getOverlay = () => getContext<Leaflet.Layer | undefined>(OVERLAY);

/**
 * Returns the [map](https://leafletjs.com/reference.html#map) around the component. Call it during the initialization of
 * a component inside of `MapContainer`.
 */
export const useMap = (): Leaflet.Map => getLeaflet('useMap').map;

/** Listens to [events of the map](https://leafletjs.com/reference.html#map-event) while the component is there, and returns the map. */
export function useMapEvents(handlers: Leaflet.LeafletEventHandlerFnMap): Leaflet.Map {
  const { map } = getLeaflet('useMapEvents');
  onMount(() => listen(map, handlers));
  return map;
}

/** Does the same as `useMapEvents` for a single event. */
export const useMapEvent = <Type extends keyof Leaflet.LeafletEventHandlerFnMap>(
  type: Type,
  handler: NonNullable<Leaflet.LeafletEventHandlerFnMap[Type]>
): Leaflet.Map => useMapEvents({ [type]: handler });
