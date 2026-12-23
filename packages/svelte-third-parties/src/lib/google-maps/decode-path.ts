/** Reads a path in the [format of Google](https://developers.google.com/maps/documentation/utilities/polylinealgorithm), which saves loading the `geometry` library for it. */
export function decodePath(encoded: string): google.maps.LatLngLiteral[] {
  let index = 0;
  const readNumber = () => {
    let bits = 0;
    let shift = 0;
    let chunk: number;
    do {
      chunk = encoded.charCodeAt(index++) - 63;
      bits |= (chunk & 31) << shift;
      shift += 5;
    } while (chunk >= 32);
    return bits & 1 ? ~(bits >> 1) : bits >> 1;
  };

  const path: google.maps.LatLngLiteral[] = [];
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    lat += readNumber();
    lng += readNumber();
    path.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return path;
}
