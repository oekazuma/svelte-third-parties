import { expect, test } from 'vite-plus/test';
import { createStaticMapsUrl, type StaticMapsApiOptions } from '#lib/google-maps/static-maps-url.ts';

const parse = (options: Partial<StaticMapsApiOptions>) => {
  const url = new URL(createStaticMapsUrl({ apiKey: 'KEY', width: 600, height: 400, ...options }));
  return { url, get: (name: string) => url.searchParams.getAll(name) };
};

test('has only the parameters that are set', () => {
  const { url } = parse({ center: { lat: 40.714728, lng: -73.998672 }, zoom: 12, language: undefined });
  expect(url.origin + url.pathname).toBe('https://maps.googleapis.com/maps/api/staticmap');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    key: 'KEY',
    size: '600x400',
    center: '40.714728,-73.998672',
    zoom: '12'
  });
  expect(parse({ center: 'Berlin', zoom: 0 }).get('zoom')).toEqual(['0']);
});

test('uses the names of Google', () => {
  const { url } = parse({
    scale: 2,
    format: 'png32',
    mapType: 'satellite',
    language: 'de',
    region: 'en',
    mapId: '8e0a97af9386fef',
    visible: ['Berlin', { lat: 1, lng: 2 }]
  });
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    scale: '2',
    format: 'png32',
    maptype: 'satellite',
    language: 'de',
    region: 'en',
    map_id: '8e0a97af9386fef',
    visible: 'Berlin|1,2'
  });
});

test('puts markers that look the same into one parameter', () => {
  const { get } = parse({
    markers: [
      { location: { lat: 1, lng: 2 }, color: 'blue', label: 'A', size: 'mid' },
      { location: 'Berlin', color: 'red', label: undefined },
      { location: 'Hamburg', size: 'mid', label: 'A', color: 'blue' },
      { location: 'Munich' },
      { location: 'Dresden', scale: 2 },
      { location: 'Cologne', icon: 'https://example.com/pin.png', anchor: 'bottom', scale: 2, color: 'blue' }
    ]
  });
  expect(get('markers')).toEqual([
    'color:blue|label:A|size:mid|1,2|Hamburg',
    'color:red|Berlin',
    'Munich',
    'scale:2|Dresden',
    'icon:https://example.com/pin.png|anchor:bottom|scale:2|Cologne'
  ]);
});

test('draws points and encoded polylines', () => {
  const { get } = parse({
    paths: [
      { coordinates: [{ lat: 1, lng: 2 }, 'Berlin'], color: '0x0000ff', weight: 0, geodesic: false },
      { coordinates: 'enc:_p~iF~ps|U', fillcolor: 'yellow' },
      { coordinates: `enc:${encodeURIComponent('_p~iF~ps|U')}` }
    ]
  });
  expect(get('path')).toEqual([
    'color:0x0000ff|weight:0|geodesic:false|1,2|Berlin',
    'fillcolor:yellow|enc:_p~iF~ps|U',
    'enc:_p~iF~ps|U'
  ]);
});

test('takes the styles of the interactive map', () => {
  const { get } = parse({
    style: [
      { featureType: 'road.local', elementType: 'geometry', stylers: [{ color: '#00ff00' }, { weight: 1 }] },
      { elementType: 'labels', stylers: [{ visibility: 'off' }] }
    ]
  });
  expect(get('style')).toEqual([
    'feature:road.local|element:geometry|color:0x00ff00|weight:1',
    'element:labels|visibility:off'
  ]);
});
