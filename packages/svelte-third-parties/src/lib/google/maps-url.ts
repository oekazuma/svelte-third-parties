export interface MapsEmbedParams {
  /** Your Google Maps Platform API key. */
  apiKey: string;
  /** [Map mode](https://developers.google.com/maps/documentation/embed/embedding-map#choosing_map_modes). */
  mode: 'place' | 'view' | 'directions' | 'streetview' | 'search';
  /** Place or search term. Required for `place` and `search`. */
  q?: string;
  /** Center of the map as `lat,lng`. Required for `view`. */
  center?: string;
  zoom?: number | string;
  // `string & {}` keeps the completion of the known values
  maptype?: 'roadmap' | 'satellite' | (string & {});
  language?: string;
  region?: string;
  /** Starting point. Required for `directions`. */
  origin?: string;
  /** End point. Required for `directions`. */
  destination?: string;
  /** Intermediate places separated by `|`, for `directions`. */
  waypoints?: string;
  /** Method of travel for `directions`. Sent as the API's `mode` parameter. */
  travelMode?: 'driving' | 'walking' | 'bicycling' | 'transit' | 'flying';
  /** Features to avoid, separated by `|`, for `directions`. */
  avoid?: string;
  units?: 'metric' | 'imperial';
  /** Position as `lat,lng`. `streetview` requires this or `pano`. */
  location?: string;
  /** Panorama ID. `streetview` requires this or `location`. */
  pano?: string;
  heading?: number | string;
  pitch?: number | string;
  fov?: number | string;
}

export function mapsEmbedUrl({ apiKey, mode, travelMode, ...params }: MapsEmbedParams): string {
  const url = new URL(mode, 'https://www.google.com/maps/embed/v1/');
  for (const [name, value] of Object.entries({ key: apiKey, ...params, mode: travelMode })) {
    if (value !== undefined) url.searchParams.set(name, String(value));
  }
  return url.href;
}
