import type * as Leaflet from 'leaflet';
import { getContext, onMount, setContext } from 'svelte';
import { listen } from './layer.svelte.js';

/** `MapContainer` renders its children only when both exist. */
interface LeafletContext {
  readonly L: typeof Leaflet;
  readonly map: Leaflet.Map;
}

/** A map, a group, or an entry of `LayersControl`. */
export interface Container {
  addLayer(layer: Leaflet.Layer): unknown;
  removeLayer(layer: Leaflet.Layer): unknown;
}

const LEAFLET = Symbol('leaflet');
const OVERLAY = Symbol('leaflet-overlay');
const CONTAINER = Symbol('leaflet-container');
const PANE = Symbol('leaflet-pane');
const PATH_OPTIONS = Symbol('leaflet-path-options');
const LAYERS_CONTROL = Symbol('leaflet-layers-control');

export function setLeaflet(context: LeafletContext) {
  setContext(LEAFLET, context);
  // A map can be in the popup of a marker of another map
  for (const key of [OVERLAY, CONTAINER, PANE, PATH_OPTIONS, LAYERS_CONTROL]) setContext(key, undefined);
}

/** Returns also the place to which the layer of a component belongs, and the name of the `Pane` around it. */
export function getLeaflet(name: string) {
  const context = getContext<LeafletContext | undefined>(LEAFLET);
  if (!context) throw new Error(`svelte-third-parties: ${name} has to be inside of MapContainer`);
  const { L, map } = context;
  return {
    L,
    map,
    container: getContext<Container | undefined>(CONTAINER) ?? map,
    pane: getContext<string | undefined>(PANE)
  };
}

export const setContainer = (container: Container) => setContext(CONTAINER, container);
export const setPane = (name: string) => setContext(PANE, name);

/** The layer to which the popups and tooltips inside of a component belong. */
export const setOverlay = (layer: Leaflet.Layer) => setContext(OVERLAY, layer);
export const getOverlay = () => getContext<Leaflet.Layer | undefined>(OVERLAY);

/** The look that a `FeatureGroup` gives to the shapes in it. */
export const setPathOptions = (options: () => Leaflet.PathOptions) => setContext(PATH_OPTIONS, options);
export const getPathOptions = () => getContext<(() => Leaflet.PathOptions) | undefined>(PATH_OPTIONS);

export const setLayersControl = (control: Leaflet.Control.Layers) => setContext(LAYERS_CONTROL, control);
export function getLayersControl(name: string) {
  const control = getContext<Leaflet.Control.Layers | undefined>(LAYERS_CONTROL);
  if (!control) throw new Error(`svelte-third-parties: ${name} has to be inside of LayersControl`);
  return control;
}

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
