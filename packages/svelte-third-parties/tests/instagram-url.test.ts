import { expect, test } from 'vite-plus/test';
import { getInstagramUrls } from '#lib/instagram/instagram-url.ts';

const POST = 'https://www.instagram.com/p/C3Sk6d2MTjI/embed/';
const embed = (url: string, captioned = false) => getInstagramUrls(url, captioned).embed;

test('knows every address of a post', () => {
  for (const url of [
    'https://www.instagram.com/p/C3Sk6d2MTjI/',
    'https://www.instagram.com/p/C3Sk6d2MTjI',
    'https://www.instagram.com/p/C3Sk6d2MTjI/?img_index=2&igsh=abc#comments',
    'https://www.instagram.com/p/C3Sk6d2MTjI/embed/captioned/',
    'https://www.instagram.com/cloudflare/p/C3Sk6d2MTjI/',
    'https://www.instagram.com/some.one_1/reel/C3Sk6d2MTjI/',
    'https://www.instagram.com/reel/C3Sk6d2MTjI/',
    'https://www.instagram.com/reels/C3Sk6d2MTjI/',
    'https://www.instagram.com/tv/C3Sk6d2MTjI/',
    'https://instagram.com/p/C3Sk6d2MTjI/',
    'https://m.instagram.com/p/C3Sk6d2MTjI/',
    'http://instagr.am/p/C3Sk6d2MTjI/'
  ]) {
    expect(embed(url), url).toBe(POST);
  }
  expect(embed('https://www.instagram.com/p/C3Sk6d2MTjI/', true)).toBe(`${POST}captioned/`);
});

test('knows the address of a profile', () => {
  const profile = 'https://www.instagram.com/some.one_1/embed/';
  expect(embed('https://www.instagram.com/some.one_1/')).toBe(profile);
  expect(embed('https://www.instagram.com/some.one_1?hl=en', true)).toBe(profile);
});

test('has no embed for anything else', () => {
  for (const url of [
    'https://www.instagram.com/',
    'https://www.instagram.com/share/p/BAbCdEfGhI/',
    'https://www.instagram.com/share/reel/BAbCdEfGhI/',
    'https://www.instagram.com/stories/some.one/123/',
    'https://www.instagram.com/some.one/reels/',
    'https://www.example.com/p/C3Sk6d2MTjI/',
    'https://www.notinstagram.com/p/C3Sk6d2MTjI/',
    'https://instagram.com.example.com/p/C3Sk6d2MTjI/'
  ]) {
    expect(getInstagramUrls(url, false), url).toEqual({ page: url });
  }
});

test('links to nothing that could run in the page', () => {
  expect(getInstagramUrls('javascript:alert(1)//www.instagram.com/p/C3Sk6d2MTjI/', false)).toEqual({});
  expect(getInstagramUrls('C3Sk6d2MTjI', false)).toEqual({});
  expect(getInstagramUrls('http://instagr.am/p/C3Sk6d2MTjI/', false).page).toBe('https://instagr.am/p/C3Sk6d2MTjI/');
});
