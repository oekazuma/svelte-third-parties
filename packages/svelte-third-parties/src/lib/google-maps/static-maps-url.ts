/** A position, or the name of a place or an address. */
export type StaticMapsLocation = google.maps.LatLngLiteral | string;

export interface StaticMapsMarker {
  location: StaticMapsLocation;
  color?: string;
  size?: 'tiny' | 'mid' | 'small';
  /** One letter from A to Z or one digit. */
  label?: string;
  /** URL of an image. `color`, `size` and `label` do not apply to it. */
  icon?: string;
  /** The point of the icon that is at the location, such as `bottom` or `10,20`. */
  anchor?: string;
  /** Multiplies the size of the marker in pixels, for use with the `scale` of the map. */
  scale?: 1 | 2 | 4;
}

export interface StaticMapsPath {
  /** Points, or a text such as `enc:` with an encoded polyline. */
  coordinates: StaticMapsLocation[] | string;
  weight?: number;
  color?: string;
  /** Fills the area that the path encloses. */
  fillcolor?: string;
  geodesic?: boolean;
}

/** The [parameters](https://developers.google.com/maps/documentation/maps-static/start#URL_Parameters) of the Maps Static API. */
export interface StaticMapsApiOptions {
  apiKey: string;
  /** In pixels, up to 640. */
  width: number;
  /** In pixels, up to 640. */
  height: number;
  /** Required together with `zoom`, unless there are `markers`, `paths` or `visible`. */
  center?: StaticMapsLocation;
  zoom?: number;
  /** `2` doubles the pixels for sharp screens. */
  scale?: number;
  format?: 'png' | 'png8' | 'png32' | 'gif' | 'jpg' | 'jpg-baseline';
  mapType?: `${google.maps.MapTypeId}`;
  language?: string;
  region?: string;
  mapId?: string;
  markers?: StaticMapsMarker[];
  paths?: StaticMapsPath[];
  /** Places that have to be visible. */
  visible?: StaticMapsLocation[];
  style?: google.maps.MapTypeStyle[];
}

const toText = (location: StaticMapsLocation) =>
  typeof location === 'string' ? location : `${location.lat},${location.lng}`;

/** The properties that have a value, as `name:value`. */
const describe = <T extends object>(source: T, names: (keyof T & string)[]) =>
  names.filter((name) => source[name] !== undefined).map((name) => `${name}:${source[name]}`);

/** Builds the URL of an image of a map, for `StaticMap`. */
export function createStaticMapsUrl({
  apiKey,
  width,
  height,
  center,
  zoom,
  scale,
  format,
  mapType,
  language,
  region,
  mapId,
  markers = [],
  paths = [],
  visible = [],
  style = []
}: StaticMapsApiOptions): string {
  const url = new URL('https://maps.googleapis.com/maps/api/staticmap');
  const add = (name: string, value: string | number | undefined) => {
    if (value !== undefined && value !== '') url.searchParams.append(name, String(value));
  };

  add('key', apiKey);
  add('size', `${width}x${height}`);
  add('center', center && toText(center));
  add('zoom', zoom);
  add('scale', scale);
  add('format', format);
  add('maptype', mapType);
  add('language', language);
  add('region', region);
  add('map_id', mapId);

  // Google allows only a few different icons, and the length of the URL has a limit too
  const locations = new Map<string, string[]>();
  for (const marker of markers) {
    const look = describe(marker, marker.icon ? ['icon', 'anchor', 'scale'] : ['color', 'label', 'size', 'scale']).join(
      '|'
    );
    locations.set(look, [...(locations.get(look) ?? []), toText(marker.location)]);
  }
  for (const [look, texts] of locations) add('markers', [...(look ? [look] : []), ...texts].join('|'));

  for (const path of paths) {
    const { coordinates } = path;
    const points = typeof coordinates === 'string' ? [decodeURIComponent(coordinates)] : coordinates.map(toText);
    add('path', [...describe(path, ['color', 'weight', 'fillcolor', 'geodesic']), ...points].join('|'));
  }

  add('visible', visible.map(toText).join('|'));

  for (const { featureType, elementType, stylers = [] } of style) {
    const rules = stylers.flatMap((styler) =>
      Object.entries(styler).map(([name, value]) => `${name}:${String(value).replace('#', '0x')}`)
    );
    const target = [featureType && `feature:${featureType}`, elementType && `element:${elementType}`];
    add('style', [...target.filter(Boolean), ...rules].join('|'));
  }

  return url.toString();
}
