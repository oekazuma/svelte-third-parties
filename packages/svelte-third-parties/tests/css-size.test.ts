import { expect, test } from 'vite-plus/test';
import { cssSize } from '#lib/google/css-size.ts';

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
