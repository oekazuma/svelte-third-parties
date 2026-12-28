import type * as Leaflet from 'leaflet';
import type { Snippet } from 'svelte';
import { followContent, followLayer, followLook, listen, withoutUndefined, type LayerProps } from './layer.svelte.js';

export interface ImageProps extends Omit<Leaflet.ImageOverlayOptions, 'attribution'>, LayerProps {
  /** Two opposite corners of the area that it covers. */
  bounds: Leaflet.LatLngBoundsExpression;
  children?: Snippet;
}

/** The options for Leaflet. An image with children takes clicks, because a popup in it would never open otherwise. */
export function getImageOptions<Props extends ImageProps>(props: Props, pane?: string, interactive?: boolean) {
  const { bounds: _, eventHandlers: __, ...options } = props;
  return withoutUndefined<Omit<Props, 'bounds' | 'eventHandlers'>>({ pane, interactive } as never, options);
}

/** Follows the props that images, videos and SVG on the map have in common. */
export function followImage(
  layer: Leaflet.ImageOverlay | Leaflet.VideoOverlay | Leaflet.SVGOverlay,
  map: Leaflet.Map,
  props: () => ImageProps
) {
  followLayer(layer, map, props);
  followContent(
    () => props().bounds,
    // Leaflet takes every form of bounds here, unlike its types
    (bounds) => void layer.setBounds(bounds as Leaflet.LatLngBounds)
  );
  followLook(layer, props);
  // Leaflet does so by itself only for images
  $effect(() =>
    listen(layer, {
      add: () => {
        if (props().zIndex !== undefined) layer.setZIndex(layer.options.zIndex ?? 1);
      }
    })
  );
}
