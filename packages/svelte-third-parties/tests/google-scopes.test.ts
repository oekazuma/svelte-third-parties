import { expect, test } from 'vite-plus/test';
import { hasGrantedAllScopesGoogle, hasGrantedAnyScopeGoogle } from '#lib/google-oauth/login.ts';

// The results are those of the functions of Google
test.each([
  [['openid'], true, true],
  [['openid', 'https://www.googleapis.com/auth/calendar'], true, true],
  [['openid', 'drive'], false, true],
  [['drive'], false, false],
  // Part of a scope
  [['https://www.googleapis.com/auth/cal'], false, false],
  [[''], false, false],
  [['openid', ''], true, true],
  [[' openid '], true, true]
] as [[string, ...string[]], boolean, boolean][])('%j: all %s, any %s', (scopes, all, any) => {
  const response = { scope: 'openid https://www.googleapis.com/auth/calendar' };
  expect(hasGrantedAllScopesGoogle(response, ...scopes)).toBe(all);
  expect(hasGrantedAnyScopeGoogle(response, ...scopes)).toBe(any);
});

test.each([undefined, {}, { scope: '' }])('no access in %j', (response) => {
  expect(hasGrantedAllScopesGoogle(response, 'openid')).toBe(false);
  expect(hasGrantedAnyScopeGoogle(response, 'openid')).toBe(false);
});
