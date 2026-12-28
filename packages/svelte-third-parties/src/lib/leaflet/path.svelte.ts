import type * as Leaflet from 'leaflet';
import { untrack, type Snippet } from 'svelte';
import { getLeaflet, getPathOptions, setOverlay } from './context.js';
import { follow, followLayer, withoutUndefined, type LayerProps } from './layer.svelte.js';

export interface PathProps extends Omit<Leaflet.PathOptions, 'attribution'>, LayerProps {
  /** The [look of the shape](https://leafletjs.com/reference.html#path). The same options also work as props. */
  pathOptions?: Leaflet.PathOptions;
  /** A `Popup` and a `Tooltip` in it belong to the shape. */
  children?: Snippet;
}

/** Puts looks together, the later ones first. The copy of `dashArray` reads its content, which the page can change in place. */
export function mergeLooks(...looks: (Leaflet.PathOptions | undefined)[]) {
  const look = withoutUndefined(...looks);
  if (Array.isArray(look.dashArray)) look.dashArray = [...look.dashArray];
  return look;
}

/** Creates the layer of a shape and follows the props that all shapes have. The component adds it to the container. */
export function createPath<Path extends Leaflet.Path>(
  name: string,
  create: (L: typeof Leaflet, options: Leaflet.PathOptions) => Path,
  props: () => PathProps
) {
  const { L, map, container, pane } = getLeaflet(name);
  const group = getPathOptions();
  const getOptions = () => {
    const { pathOptions, eventHandlers: _, ...options } = props();
    return mergeLooks({ pane }, group?.(), options, pathOptions);
  };
  const layer = untrack(() => create(L, getOptions()));
  setOverlay(layer);
  followLayer(layer, map, () => ({ eventHandlers: props().eventHandlers, attribution: getOptions().attribution }));

  // `setStyle` leaves an option as it was when the page takes it away
  const defaults: Leaflet.PathOptions = Object.getPrototypeOf(layer.options);
  const look = Object.keys(L.Path.prototype.options) as (keyof Leaflet.PathOptions)[];
  follow(getOptions, (options) => {
    layer.setStyle({ ...Object.fromEntries(look.map((name) => [name, defaults[name]])), ...options });
  });
  return { layer, container };
}
