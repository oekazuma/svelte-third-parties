import { expect, test } from 'vite-plus/test';
import { mapsEmbedUrl } from '#lib/google/maps-url.ts';

test('includes only the parameters that were given', () => {
  expect(mapsEmbedUrl({ apiKey: 'KEY', mode: 'place', q: 'Brooklyn Bridge, New York', zoom: undefined })).toBe(
    'https://www.google.com/maps/embed/v1/place?key=KEY&q=Brooklyn+Bridge%2C+New+York'
  );
});

test('keeps zero values', () => {
  const url = new URL(mapsEmbedUrl({ apiKey: 'KEY', mode: 'streetview', location: '0,0', heading: 0, zoom: 0 }));
  expect(url.searchParams.get('heading')).toBe('0');
  expect(url.searchParams.get('zoom')).toBe('0');
});

test('sends travelMode as the mode parameter of directions', () => {
  const url = new URL(
    mapsEmbedUrl({ apiKey: 'KEY', mode: 'directions', origin: 'Oslo', destination: 'Bergen', travelMode: 'transit' })
  );
  expect(url.pathname).toBe('/maps/embed/v1/directions');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    key: 'KEY',
    origin: 'Oslo',
    destination: 'Bergen',
    mode: 'transit'
  });
});
