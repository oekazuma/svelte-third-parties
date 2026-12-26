import { expect, test, vi } from 'vite-plus/test';
import { getFormId, getFormUrl, type PageInfo } from '#lib/typeform/form-url.ts';

const page: PageInfo = { hostname: 'www.example.com', search: '', href: '', title: '', cookie: '', heading: false };
const parse = (...args: Parameters<typeof getFormUrl>) => {
  const url = new URL(getFormUrl(...args)!);
  return {
    path: url.origin + url.pathname,
    query: Object.fromEntries(url.searchParams),
    hash: Object.fromEntries(new URLSearchParams(url.hash.slice(1)))
  };
};
const defaults = {
  'typeform-embed-id': 'svelte-third-parties',
  'typeform-embed': 'embed-widget',
  'typeform-source': 'example.com',
  'typeform-medium': 'svelte-third-parties',
  'typeform-embed-handles-redirect': '1'
};

test('names the page around the form and nothing that is not set', () => {
  expect(parse({ id: 'abc', hideFooter: false, opacity: undefined }, 'embed-widget', page)).toEqual({
    path: 'https://form.typeform.com/to/abc',
    query: defaults,
    hash: {}
  });
});

test('takes the region, a domain of the page or a whole URL', () => {
  const path = (options: Parameters<typeof getFormUrl>[0]) => parse(options, 'popup-blank', page).path;
  expect(path({ id: 'abc', region: 'eu' })).toBe('https://form.typeform.eu/to/abc');
  expect(path({ id: 'abc', region: 'eu', domain: 'forms.example.com' })).toBe('https://forms.example.com/to/abc');
  expect(path({ id: 'https://you.typeform.com/to/abc' })).toBe('https://you.typeform.com/to/abc');
  expect(path({ id: 'HTTPS://you.typeform.com/to/abc' })).toBe('https://you.typeform.com/to/abc');
  expect(
    parse({ id: 'https://you.typeform.com/to/abc?a=1#b=2', hidden: { c: '3' } }, 'embed-widget', page)
  ).toMatchObject({ query: { a: '1' }, hash: { b: '2', c: '3' } });
});

test('refuses a URL that is not https', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(getFormUrl({ id: 'http://form.typeform.com/to/abc' }, 'embed-widget', page)).toBeUndefined();
  expect(getFormUrl({ id: 'abc', domain: 'not a host' }, 'embed-widget', page)).toBeUndefined();
  expect(error).toHaveBeenCalledTimes(2);
  error.mockRestore();
});

test('passes on every setting', () => {
  const { query } = parse(
    {
      id: 'abc',
      source: 'shop',
      medium: 'plugin',
      mediumVersion: '2',
      hideFooter: true,
      hideHeaders: true,
      opacity: 0,
      disableTracking: true,
      forceTouch: true,
      redirectTarget: '_top',
      disableScroll: true,
      noHeading: true,
      noScrollbars: true,
      shareGaInstance: 'G-1',
      tracking: { utm_source: 'news' }
    },
    'popup-drawer',
    page,
    { 'typeform-embed-auto-resize': true, 'add-placeholder-ws': false }
  );
  expect(query).toEqual({
    ...defaults,
    'typeform-embed': 'popup-drawer',
    'typeform-source': 'shop',
    'typeform-medium': 'plugin',
    'typeform-medium-version': '2',
    'embed-hide-footer': 'true',
    'embed-hide-headers': 'true',
    'embed-opacity': '0',
    'disable-tracking': 'true',
    'force-touch': 'true',
    'typeform-embed-redirect-target': '_top',
    'typeform-embed-disable-scroll': 'true',
    'typeform-embed-no-heading': 'true',
    'typeform-embed-no-scrollbars': 'true',
    'typeform-embed-auto-resize': 'true',
    'share-ga-instance': 'true',
    utm_source: 'news'
  });
});

test('the sandbox sends nothing to the statistics', () => {
  expect(parse({ id: 'abc', enableSandbox: true }, 'embed-widget', page).query).toEqual({
    ...defaults,
    'enable-sandbox': 'true',
    'disable-tracking': 'true'
  });
});

test('leaves the first heading to a page that has one, unless the page decides', () => {
  const heading = (noHeading?: boolean) =>
    parse({ id: 'abc', noHeading }, 'embed-widget', { ...page, heading: true }).query['typeform-embed-no-heading'];
  expect(heading()).toBe('true');
  expect(heading(false)).toBeUndefined();
});

test('keeps hidden fields and answers out of the request, without the empty ones', () => {
  const hidden = { user: 'Ada L', plan: '', team: undefined as unknown as string };
  expect(parse({ id: 'abc', hidden, preselect: { question: 'answer' } }, 'embed-widget', page)).toEqual({
    path: 'https://form.typeform.com/to/abc',
    query: defaults,
    hash: { user: 'Ada L', 'answers-question': 'answer' }
  });
});

test('takes over parameters of the page as hidden fields, which change neither the settings nor other fields', () => {
  const search = '?USER=Eve&user=Eve&plan=pro&empty=&enable-sandbox=true';
  const url = (transitiveSearchParams: boolean | string[]) =>
    parse({ id: 'abc', hidden: { user: 'Ada' }, transitiveSearchParams }, 'embed-widget', { ...page, search });
  expect(url(true).query).toEqual(defaults);
  // Typeform ignores the case of a name and takes the first one
  expect(Object.entries(url(true).hash)).toEqual([
    ['user', 'Ada'],
    ['USER', 'Eve'],
    ['plan', 'pro'],
    ['enable-sandbox', 'true']
  ]);
  expect(url(['plan', 'user', 'missing'])).toMatchObject({ query: defaults, hash: { user: 'Ada', plan: 'pro' } });
  expect(url(['missing']).hash).toEqual({ user: 'Ada' });
  expect(url(false).hash).toEqual({ user: 'Ada' });
});

test('a prop that is false turns off what the address of the form says', () => {
  const id =
    'https://form.typeform.com/to/abc?enable-sandbox=true&embed-hide-footer=true&typeform-embed-no-heading=true';
  expect(parse({ id }, 'embed-widget', page).query).toEqual({
    ...defaults,
    'enable-sandbox': 'true',
    'embed-hide-footer': 'true',
    'typeform-embed-no-heading': 'true'
  });
  expect(parse({ id, enableSandbox: false, hideFooter: false, noHeading: false }, 'embed-widget', page).query).toEqual(
    defaults
  );
});

test('tracking changes no settings', () => {
  const tracking = { utm_source: 'news', 'enable-sandbox': 'true', 'disable-tracking': 'false' };
  expect(parse({ id: 'abc', tracking, disableTracking: true }, 'embed-widget', page).query).toEqual({
    ...defaults,
    'disable-tracking': 'true',
    utm_source: 'news'
  });
});

test('the order of the values does not change the address', () => {
  const url = (hidden: Record<string, string>, tracking: Record<string, string>) =>
    getFormUrl({ id: 'abc', hidden, tracking }, 'embed-widget', page);
  expect(url({ a: '1', b: '2' }, { utm_source: 'x', utm_medium: 'y' })).toBe(
    url({ b: '2', a: '1' }, { utm_medium: 'y', utm_source: 'x' })
  );
});

test('adds the fields of HubSpot', () => {
  const hubspotPage = { ...page, title: 'Prices', href: 'https://example.com/prices', cookie: 'a=1; hubspotutk=xyz' };
  expect(parse({ id: 'abc', hubspot: true, hidden: { a: 'b' } }, 'embed-widget', hubspotPage).hash).toEqual({
    a: 'b',
    hubspot_page_name: 'Prices',
    hubspot_page_url: 'https://example.com/prices',
    hubspot_utk: 'xyz'
  });
});

test.each(['abc', 'https://form.typeform.com/to/abc', 'https://you.typeform.com/to/abc/?a=b#name=Ada'])(
  'finds the ID of the form in %s',
  (id) => expect(getFormId(id)).toBe('abc')
);
