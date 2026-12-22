export interface MapEvent<Detail = unknown> {
  type: string;
  map: google.maps.Map;
  detail: Detail;
  stoppable: boolean;
  stop: () => void;
  domEvent?: Event;
}

export type MapMouseEvent = MapEvent<{ latLng: google.maps.LatLngLiteral | null; placeId: string | null }>;

export type MapCameraChangedEvent = MapEvent<{
  center: google.maps.LatLngLiteral;
  bounds: google.maps.LatLngBoundsLiteral;
  zoom: number;
  heading: number;
  tilt: number;
}>;

export interface MapEventProps {
  onBoundsChanged?: (event: MapCameraChangedEvent) => void;
  onCenterChanged?: (event: MapCameraChangedEvent) => void;
  onHeadingChanged?: (event: MapCameraChangedEvent) => void;
  onTiltChanged?: (event: MapCameraChangedEvent) => void;
  onZoomChanged?: (event: MapCameraChangedEvent) => void;
  /** Runs for every change of the camera, whatever caused it. */
  onCameraChanged?: (event: MapCameraChangedEvent) => void;

  onClick?: (event: MapMouseEvent) => void;
  onDblclick?: (event: MapMouseEvent) => void;
  onContextmenu?: (event: MapMouseEvent) => void;
  onMousemove?: (event: MapMouseEvent) => void;
  onMouseover?: (event: MapMouseEvent) => void;
  onMouseout?: (event: MapMouseEvent) => void;

  onDrag?: (event: MapEvent) => void;
  onDragend?: (event: MapEvent) => void;
  onDragstart?: (event: MapEvent) => void;
  onTilesLoaded?: (event: MapEvent) => void;
  /** Runs when the map comes to rest after it was moved. */
  onIdle?: (event: MapEvent) => void;
  onProjectionChanged?: (event: MapEvent) => void;
  onIsFractionalZoomEnabledChanged?: (event: MapEvent) => void;
  onMapCapabilitiesChanged?: (event: MapEvent) => void;
  onMapTypeIdChanged?: (event: MapEvent) => void;
  onRenderingTypeChanged?: (event: MapEvent) => void;
}

/** The names of the events in the API of Google. */
export const eventTypes: Record<keyof MapEventProps, string> = {
  onBoundsChanged: 'bounds_changed',
  onCenterChanged: 'center_changed',
  onHeadingChanged: 'heading_changed',
  onTiltChanged: 'tilt_changed',
  onZoomChanged: 'zoom_changed',
  onCameraChanged: 'bounds_changed',
  onClick: 'click',
  onDblclick: 'dblclick',
  onContextmenu: 'contextmenu',
  onMousemove: 'mousemove',
  onMouseover: 'mouseover',
  onMouseout: 'mouseout',
  onDrag: 'drag',
  onDragend: 'dragend',
  onDragstart: 'dragstart',
  onTilesLoaded: 'tilesloaded',
  onIdle: 'idle',
  onProjectionChanged: 'projection_changed',
  onIsFractionalZoomEnabledChanged: 'isfractionalzoomenabled_changed',
  onMapCapabilitiesChanged: 'mapcapabilities_changed',
  onMapTypeIdChanged: 'maptypeid_changed',
  onRenderingTypeChanged: 'renderingtype_changed'
};

const cameraEvents = ['bounds_changed', 'center_changed', 'heading_changed', 'tilt_changed', 'zoom_changed'];

function createMapEvent(type: string, map: google.maps.Map, source?: google.maps.IconMouseEvent): MapEvent | undefined {
  const event = { type, map, detail: {}, stoppable: false, stop: () => {} };

  if (cameraEvents.includes(type)) {
    const center = map.getCenter();
    const bounds = map.getBounds();
    // The map has no size yet
    if (!center || !bounds) return;
    const detail = {
      center: center.toJSON(),
      bounds: bounds.toJSON(),
      zoom: map.getZoom(),
      heading: map.getHeading() ?? 0,
      tilt: map.getTilt() ?? 0
    };
    return { ...event, detail };
  }

  if (!source?.domEvent) return event;
  const detail = { latLng: source.latLng?.toJSON() ?? null, placeId: source.placeId ?? null };
  return { ...event, detail, domEvent: source.domEvent, stoppable: true, stop: () => source.stop() };
}

/** Adds the handlers that are set and returns a function that removes them. */
export function listen(map: google.maps.Map, handlers: MapEventProps): () => void {
  const listeners = (Object.keys(eventTypes) as (keyof MapEventProps)[]).flatMap((name) => {
    const handler = handlers[name] as ((event: MapEvent) => void) | undefined;
    if (!handler) return [];
    return map.addListener(eventTypes[name], (source?: google.maps.IconMouseEvent) => {
      const event = createMapEvent(eventTypes[name], map, source);
      if (event) handler(event);
    });
  });
  return () => listeners.forEach((listener) => listener.remove());
}
