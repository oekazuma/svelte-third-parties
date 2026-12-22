import { expect, test } from 'vite-plus/test';
import { cssSize, withSizes } from '#lib/google/css-size.ts';

test.each([
  [200, '200px'],
  [0, '0px'],
  ['200', '200px'],
  ['100%', '100%'],
  ['20rem', '20rem'],
  [undefined, undefined]
])('cssSize(%j) is %j', (value, expected) => {
  expect(cssSize(value)).toBe(expected);
});

test('withSizes appends only the sizes that are set', () => {
  expect(withSizes('width: 50%', { width: undefined, height: 200 })).toBe('width: 50%; height: 200px');
  expect(withSizes(undefined, { width: '100%' })).toBe('width: 100%');
  expect(withSizes(undefined, { width: undefined })).toBeUndefined();
});
