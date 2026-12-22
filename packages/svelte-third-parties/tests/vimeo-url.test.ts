import { expect, test } from 'vite-plus/test';
import { getVimeoUrls } from '#lib/vimeo/vimeo-url.ts';

test('asks the player not to track by default', () => {
  expect(getVimeoUrls(76979871)).toEqual({
    player: 'https://player.vimeo.com/video/76979871?dnt=1',
    page: 'https://vimeo.com/76979871'
  });
  expect(getVimeoUrls('76979871', 'dnt=0').player).toBe('https://player.vimeo.com/video/76979871?dnt=0');
});

test('uses the hash of an unlisted video in both URLs', () => {
  expect(getVimeoUrls('76979871', 'h=8272103f6e&loop=1')).toEqual({
    player: 'https://player.vimeo.com/video/76979871?h=8272103f6e&loop=1&dnt=1',
    page: 'https://vimeo.com/76979871/8272103f6e'
  });
});

test('escapes the ID', () => {
  expect(getVimeoUrls('1/2?a#b').page).toBe('https://vimeo.com/1%2F2%3Fa%23b');
});
