import { expect, test } from 'vite-plus/test';
import { decodePath } from '#lib/google-maps/decode-path.ts';

test('reads the example of Google', () => {
  expect(decodePath('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([
    { lat: 38.5, lng: -120.2 },
    { lat: 40.7, lng: -120.95 },
    { lat: 43.252, lng: -126.453 }
  ]);
  expect(decodePath('')).toEqual([]);
});
