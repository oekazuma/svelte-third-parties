import type { Page, Route } from '@playwright/test';
import { expect, test } from './fixtures';

// The pages use the real `mixpanel-browser`. Its requests go to a made-up host, and these tests answer them.
interface Sent {
  event: string;
  host: string;
  properties: Record<string, unknown>;
}

let sent: Sent[];
let profiles: object[];
let requests: URL[];
let errors: Error[];
let warnings: string[];

const headers = {
  'access-control-allow-credentials': 'true',
  'access-control-allow-headers': 'authorization,content-type,traceparent'
};
const flags = {
  flags: {
    color: { variant_key: 'blue', variant_value: 'Blue' },
    beta: { variant_key: 'on', variant_value: true }
  },
  pending_first_time_events: [
    {
      flag_key: 'late',
      flag_id: 'late',
      project_id: 1,
      first_time_event_hash: 'late',
      event_name: 'Bought',
      property_filters: { '>': [{ var: 'price' }, 5] },
      pending_variant: { variant_key: 'on', variant_value: 'Late' }
    }
  ]
};

test.beforeEach(async ({ page }) => {
  sent = [];
  profiles = [];
  requests = [];
  errors = [];
  warnings = [];
  page.on('pageerror', (error) => errors.push(error));
  page.on('console', (entry) => entry.type() === 'warning' && warnings.push(entry.text()));
  page.on('request', (request) => requests.push(new URL(request.url())));
  await page.route(
    (url) => url.hostname.endsWith('example.com'),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const answer = { ...headers, 'access-control-allow-origin': new URL(page.url()).origin };
      const data = new URLSearchParams(request.postData() ?? '').get('data');
      if (data) {
        const entries = [JSON.parse(data)].flat();
        if (url.pathname === '/track/') for (const entry of entries) sent.push({ ...entry, host: url.hostname });
        else profiles.push(...entries);
      }
      const json = url.pathname === '/flags/' ? flags : { status: 1 };
      await route.fulfill(
        request.method() === 'OPTIONS' ? { status: 204, headers: answer } : { headers: answer, json }
      );
    }
  );
});
test.afterEach(() => expect(errors).toEqual([]));

const events = (...names: string[]) => sent.filter(({ event }) => names.includes(event));
const views = () => events('$mp_web_page_view');
const hosts = () => [...new Set(requests.map(({ hostname }) => hostname))].filter((name) => name !== 'localhost');
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const output = (page: Page, name: string) => page.getByTestId(name);
const FALLBACKS = '["control",false,true,0]';

/** Hands every request for the file with Mixpanel to `handle`. */
const routeLibrary = (page: Page, handle: (route: Route) => Promise<void>) =>
  page.route('**/_app/immutable/**/*.js', async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes('__mp_opt_in_out_')) await handle(route);
    else await route.fulfill({ response });
  });

test('counts every page once, with its own title', async ({ page }) => {
  await page.goto('/mixpanel');
  await expect.poll(() => views().length).toBe(1);
  for (const name of ['Next', 'First']) {
    await page.getByRole('link', { name }).click();
    await expect(page.getByRole('heading')).toHaveText(name);
  }
  await expect.poll(() => views().length).toBe(3);
  expect(views().map(({ properties }) => [properties.current_url_path, properties.current_page_title])).toEqual([
    ['/mixpanel', 'First page'],
    ['/mixpanel/next', 'Next page'],
    ['/mixpanel', 'First page']
  ]);
  await expect(output(page, 'loaded')).toHaveText('string false');
});

test('sends the calls from before the library in their order', async ({ page }) => {
  await page.goto('/mixpanel?early&later');
  await expect(output(page, 'early')).toHaveText('[null,false,"control",false,0]');
  expect(hosts()).toEqual([]);

  await click(page, 'Track');
  await expect.poll(() => events('Click').length).toBe(1);
  const names = ['First', '$identify', 'Second', '$mp_web_page_view', 'Click'];
  expect(events(...names).map(({ event }) => event)).toEqual(names);
  expect(events('First')[0].properties.plan).toBeUndefined();
  expect(events('Second')[0].properties).toMatchObject({ plan: 'pro', distinct_id: 'visitor' });
  await expect
    .poll(() => profiles)
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({ $set: expect.objectContaining({ size: 'L' }), $distinct_id: 'visitor' }),
        expect.objectContaining({ $set: { seats: 5 }, $group_key: 'company', $group_id: 'acme' })
      ])
    );
});

test('keeps the page and the time of the calls that wait', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await routeLibrary(page, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/mixpanel?q=1');
  await click(page, 'Track');
  const begun = Date.now();
  await click(page, 'Start');
  await click(page, 'Stop');
  const longest = (Date.now() - begun) / 1000;
  await click(page, 'Start');
  const started = Date.now();
  await click(page, 'Start view');
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByRole('heading')).toHaveText('Next');
  const released = Date.now();
  // Long enough to be seen in a duration that contains the waiting
  await page.waitForTimeout(500);
  release();

  await expect.poll(() => views().length).toBe(2);
  const [first, next] = views().map(({ properties }) => properties);
  expect(first).toMatchObject({
    current_url_path: '/mixpanel',
    current_url_search: '?q=1',
    current_page_title: 'First page'
  });
  expect(first.$current_url).toMatch(/\/mixpanel\?q=1$/);
  expect(first.time as number).toBeLessThan(released / 1000);
  expect(next).toMatchObject({ current_url_path: '/mixpanel/next', current_page_title: 'Next page' });
  expect(next.$duration as number).toBeLessThanOrEqual((released - started) / 1000);
  expect(events('Click')[0].properties.$current_url).toMatch(/\/mixpanel\?q=1$/);

  const elapsed = (Date.now() - started) / 1000;
  await click(page, 'Stop');
  await expect.poll(() => events('Timed').length).toBe(2);
  const [short, long] = events('Timed').map(({ properties }) => properties);
  expect(short.$duration as number).toBeLessThanOrEqual(longest);
  expect(long.$duration as number).toBeGreaterThanOrEqual(elapsed);
  expect(long.$current_url).toMatch(/\/mixpanel\/next$/);
});

test('gives the flags when they are there', async ({ page }) => {
  expect(await (await page.request.get('/mixpanel?flags')).text()).toContain('Waiting');
  await page.goto('/mixpanel?flags');
  await expect(output(page, 'flags')).toHaveText('["Blue",true,true,2]');

  // This flag waits for an event with a certain property, for which Mixpanel loads another file
  await click(page, 'Ask');
  await expect(output(page, 'asked')).toHaveText('control');
  await click(page, 'Buy');
  await expect(async () => {
    await click(page, 'Ask');
    await expect(output(page, 'asked')).toHaveText('Late', { timeout: 200 });
  }).toPass();
  expect(hosts()).toEqual(['mixpanel.example.com']);
});

test('loads the recorder only for a recording, from the site itself', async ({ page }) => {
  await page.goto('/mixpanel');
  await expect.poll(() => views().length).toBe(1);
  const files = () => requests.filter(({ pathname }) => pathname.endsWith('.js')).length;
  const before = files();
  await click(page, 'Track');
  await expect.poll(() => events('Click').length).toBe(1);
  expect(files()).toBe(before);

  await click(page, 'Record');
  await expect.poll(files).toBe(before + 1);
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByRole('heading')).toHaveText('Next');
  await expect(async () => {
    await click(page, 'Track');
    expect(events('Click').at(-1)?.properties.$mp_replay_id).toEqual(expect.any(String));
  }).toPass();
  // Mixpanel sends nothing of a recording that ends while it still prepares the first request
  await page.waitForTimeout(500);
  await click(page, 'End record');
  await expect.poll(() => requests.some(({ pathname }) => pathname === '/record/')).toBe(true);
  expect(hosts()).toEqual(['mixpanel.example.com']);
});

test('keeps and sends nothing before the consent', async ({ page, context }) => {
  await page.goto('/mixpanel?consent&early');
  await expect(output(page, 'loaded')).toHaveText(/false$/);
  await click(page, 'Track');
  const kept = async () => [
    ...(await context.cookies()).map(({ name }) => name),
    ...(await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]))
  ];
  expect(await kept()).toEqual([]);
  expect(hosts()).toEqual([]);

  await click(page, 'Accept');
  await click(page, 'Track');
  await expect.poll(() => events('Click').length).toBe(1);
  expect(events('First', '$mp_web_page_view')).toEqual([]);
  expect(await kept()).not.toEqual([]);

  // The choice holds for the next visit
  await page.goto('/mixpanel?consent');
  await expect.poll(() => views().length).toBe(1);
  await expect(output(page, 'loaded')).toHaveText('string true');
});

test('takes over a new config, and starts only once', async ({ page }) => {
  await page.goto('/mixpanel?autocapture');
  const automatic = () => views().filter(({ properties }) => properties.$mp_autocapture);
  await expect.poll(() => automatic().length).toBe(1);
  await click(page, 'Toggle');
  await expect(page.getByRole('heading')).toBeHidden();
  await click(page, 'Track');
  await click(page, 'Toggle');
  await expect(page.getByRole('heading')).toBeVisible();
  await click(page, 'Track');
  await click(page, 'Other host');
  await click(page, 'Track');
  await expect
    .poll(() => events('Click').map(({ host }) => host))
    .toEqual(['mixpanel.example.com', 'mixpanel.example.com', 'other.example.com']);
  // With every setting in place of the new one, Mixpanel would count the page again
  expect(automatic()).toHaveLength(1);

  // The page changes a value in the object that it has passed
  expect(events('$mp_click')).toEqual([]);
  await click(page, 'Capture clicks');
  await click(page, 'Track');
  await expect.poll(() => events('$mp_click').length).toBeGreaterThan(0);
  expect(warnings.filter((text) => /mixpanel/i.test(text))).toEqual([]);
});

test('goes on waiting for the other provider when one of them goes', async ({ page }) => {
  await page.goto('/mixpanel?later&two');
  // Without the pointer, which would start Mixpanel
  await page.getByRole('button', { name: 'Toggle' }).dispatchEvent('click');
  await expect(page.getByRole('heading')).toBeHidden();
  expect(hosts()).toEqual([]);
  await click(page, 'Track');
  await expect.poll(() => events('Click').length).toBe(1);
  expect(views()).toHaveLength(1);
});

test('answers with the fallback when the provider goes before its start', async ({ page }) => {
  await page.goto('/mixpanel?later');
  await page.getByRole('button', { name: 'Ask' }).dispatchEvent('click');
  await expect(output(page, 'flags')).toHaveText('Waiting');
  await expect(output(page, 'asked')).toHaveText('');
  await page.getByRole('button', { name: 'Toggle' }).dispatchEvent('click');
  await expect(output(page, 'asked')).toHaveText('control');
  expect(hosts()).toEqual([]);
});

test('works with an instance of the page', async ({ page }) => {
  await page.goto('/mixpanelClient');
  await click(page, 'Track');
  await expect.poll(() => events('Click').length).toBe(1);
  expect(events('Click')[0].properties.id).toBe(events('Click')[0].properties.distinct_id);
});

test('does nothing without a token', async ({ page }) => {
  await page.goto('/mixpanel?noToken&early');
  await expect(output(page, 'flags')).toHaveText(FALLBACKS);
  await click(page, 'Track');
  expect(warnings.filter((text) => text.includes('MixpanelProvider'))).toHaveLength(1);
  expect(hosts()).toEqual([]);
});

test('says that there is no provider', async ({ page }) => {
  await page.goto('/mixpanel?noProvider');
  await click(page, 'Track');
  expect(warnings.filter((text) => text.includes('Mixpanel has not been initialized'))).toHaveLength(2);
  expect(hosts()).toEqual([]);
});

test('does not disturb the page when a content blocker stops the requests', async ({ page }) => {
  await page.route(
    (url) => url.hostname.endsWith('example.com'),
    (route) => route.abort()
  );
  await page.goto('/mixpanel?early&flags');
  await click(page, 'Track');
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByRole('heading')).toHaveText('Next');
  await page.getByRole('link', { name: 'First' }).click();
  await expect(output(page, 'flags')).toHaveText(FALLBACKS);
});

test('does not disturb the page when the library cannot be loaded', async ({ page }) => {
  let fails = true;
  await routeLibrary(page, (route) => (fails ? route.abort() : route.continue()));
  const reported = page.waitForEvent('console', (entry) =>
    entry.text().includes('mixpanel-browser could not be loaded')
  );
  await page.goto('/mixpanel');
  await reported;
  await expect(output(page, 'flags')).toHaveText(FALLBACKS);
  await click(page, 'Track');
  expect(hosts()).toEqual([]);

  // With another config the provider tries again
  fails = false;
  await click(page, 'Other host');
  await expect(output(page, 'loaded')).toHaveText('string false');
  await click(page, 'Track');
  await expect.poll(() => events('Click').length).toBe(1);
});
