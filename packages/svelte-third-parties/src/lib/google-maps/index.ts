/// <reference types="google.maps" preserve="true" />
export { default as APIProvider } from './APIProvider.svelte';
export { default as AdvancedMarker } from './AdvancedMarker.svelte';
export { default as Circle } from './Circle.svelte';
export { default as InfoWindow } from './InfoWindow.svelte';
export { default as Map } from './Map.svelte';
export { default as MapControl } from './MapControl.svelte';
export { default as MarkerClusterer } from './MarkerClusterer.svelte';
export { default as Pin } from './Pin.svelte';
export { default as Polygon } from './Polygon.svelte';
export { default as Polyline } from './Polyline.svelte';
export { default as Rectangle } from './Rectangle.svelte';
export { default as StaticMap } from './StaticMap.svelte';
export { useMap } from './context.js';
export { ControlPosition } from './control-position.js';
export { createStaticMapsUrl } from './static-maps-url.js';
export type { MapCameraChangedEvent, MapEvent, MapMouseEvent } from './map-events.js';
export type { StaticMapsApiOptions, StaticMapsLocation, StaticMapsMarker, StaticMapsPath } from './static-maps-url.js';
