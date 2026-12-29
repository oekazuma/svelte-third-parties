import type { Page, Route } from '@playwright/test';
import { expect, test } from './fixtures';

// The pages use the real `posthog-js`. Its requests go to a made-up host, and these tests answer them.
interface Sent {
  event: string;
  timestamp: string;
  host: string;
  properties: Record<string, unknown>;
}

let sent: Sent[];
let hosts: string[];
let flags: Record<string, unknown>;
let errors: Error[];
let warnings: string[];

const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

test.beforeEach(async ({ page }) => {
  sent = [];
  hosts = [];
  errors = [];
  warnings = [];
  flags = { beta: true, off: false, color: 'blue' };
  page.on('pageerror', (error) => errors.push(error));
  page.on('console', (entry) => entry.type() === 'warning' && warnings.push(entry.text()));
  await page.route(
    (url) => url.hostname.endsWith('example.com'),
    async (route) => {
      const url = new URL(route.request().url());
      hosts.push(url.hostname);
      if (url.pathname.startsWith('/flags')) {
        const featureFlagPayloads = flags.color && { color: JSON.stringify({ text: `Payload ${flags.color}` }) };
        await route.fulfill({
          headers,
          json: { featureFlags: flags, featureFlagPayloads, errorsWhileComputingFlags: false }
        });
        return;
      }
      // What PostHog sends when the visitor leaves is no JSON
      const body = route.request().postData() ?? '';
      if (url.pathname.startsWith('/e') && body.startsWith('{')) {
        for (const event of JSON.parse(body).batch) sent.push({ ...event, host: url.hostname });
      }
      await route.fulfill({ headers, json: {} });
    }
  );
});
test.afterEach(() => expect(errors).toEqual([]));

const events = (...names: string[]) => sent.filter(({ event }) => names.includes(event));
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const output = (page: Page, name: string) => page.getByTestId(name);
const LOADED = '[true,true,"blue",{"text":"Payload blue"}]';
const UNKNOWN = '[null,true,null,null]';

/** Hands every request for the file with `posthog-js` to `handle`. */
const routeLibrary = (page: Page, handle: (route: Route) => Promise<void>) =>
  page.route('**/_app/immutable/**/*.js', async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes('__ph_opt_in_out_')) await handle(route);
    else await route.fulfill({ response });
  });

test('counts every page once, with its own title', async ({ page }) => {
  await page.goto('/posthog');
  await expect.poll(() => events('$pageview').length).toBe(1);
  for (const name of ['Next', 'First']) {
    await page.getByRole('link', { name }).click();
    await expect(page.getByRole('heading')).toHaveText(name);
  }
  await expect.poll(() => events('$pageview').length).toBe(3);
  expect(events('$pageview').map(({ properties }) => [properties.$pathname, properties.title])).toEqual([
    ['/posthog', 'First page'],
    ['/posthog/next', 'Next page'],
    ['/posthog', 'First page']
  ]);
});

test('sends the calls from before the library in their order', async ({ page }) => {
  await page.goto('/posthog?early&later');
  await expect(output(page, 'flags')).toHaveText(UNKNOWN);
  expect(hosts).toEqual([]);

  await click(page, 'Capture');
  const names = ['First', '$set', 'Second', '$pageview', 'Click'];
  await expect.poll(() => events('Click').length).toBe(1);
  expect(events('First', 'Second', '$pageview', 'Click').map(({ event }) => event)).toEqual(
    names.filter((name) => name !== '$set')
  );
  expect(events('Second')[0].properties.loaded).toBe(false);
  expect(events('$set').some(({ properties }) => JSON.stringify(properties.$set)?.includes('"plan":"pro"'))).toBe(true);

  // The first of the two listeners counts single calls, the second, which has ended before the library came, hundreds
  await expect(output(page, 'flags')).toHaveText(LOADED);
  await expect(output(page, 'calls')).toHaveText(/^[1-9]\d?$/);
});

test('keeps the page and the time of the calls that wait', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await routeLibrary(page, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/posthog?early#secret');
  await click(page, 'Capture');
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByRole('heading')).toHaveText('Next');
  const released = Date.now();
  release();

  await expect.poll(() => events('$pageview').length).toBe(2);
  const [first, next] = events('$pageview');
  expect(first.properties).toMatchObject({ $pathname: '/posthog' });
  expect(next.properties).toMatchObject({ $pathname: '/posthog/next', title: 'Next page' });
  expect(Date.parse(first.timestamp)).toBeLessThan(released);
  // PostHog leaves out the hash too
  expect(first.properties.$current_url).toMatch(/\/posthog\?early$/);
  expect(events('Click')[0].properties.$pathname).toBe('/posthog');
  await expect(output(page, 'log')).toContainText('$pageview');

  await click(page, 'Capture');
  await expect.poll(() => events('Click').length).toBe(2);
  expect(events('Click')[1].properties.$pathname).toBe('/posthog/next');
});

test('goes on waiting for the other provider when one of them goes', async ({ page }) => {
  await page.goto('/posthog?later&two');
  // Without the pointer, which would start PostHog
  await page.getByRole('button', { name: 'Toggle' }).dispatchEvent('click');
  await expect(output(page, 'flags')).toBeHidden();
  expect(hosts).toEqual([]);
  await click(page, 'Capture');
  await expect.poll(() => events('Click').length).toBe(1);
  expect(events('$pageview')).toHaveLength(1);
});

test('gives the flags when they arrive, and when they change', async ({ page }) => {
  await page.goto('/posthog');
  await expect(output(page, 'flags')).toHaveText(LOADED);
  await expect(output(page, 'active')).toHaveText('beta,color');
  expect(JSON.parse(await output(page, 'result').innerText())).toMatchObject({
    key: 'color',
    enabled: true,
    variant: 'blue',
    payload: { text: 'Payload blue' }
  });

  await click(page, 'Other flag');
  await expect(output(page, 'flags')).toContainText('[false,');
  flags = { off: true, color: 'green' };
  await click(page, 'Identify');
  await expect(output(page, 'flags')).toHaveText('[true,true,"green",{"text":"Payload green"}]');
  await expect(output(page, 'active')).toHaveText('off,color');
});

test('has the flags of the last visit before the new ones arrive', async ({ page }) => {
  await page.goto('/posthog');
  await expect(output(page, 'flags')).toHaveText(LOADED);
  await page.route(/\/flags/, () => {});
  await page.goto('/posthog');
  await expect(output(page, 'flags')).toHaveText(LOADED);
});

test('renders the given flags on the server', async ({ page }) => {
  const html = await (await page.request.get('/posthog?bootstrap')).text();
  const text = html.replaceAll('&quot;', '"');
  expect(text).toContain('[true,true,"red",{"text":"Early"}]');
  expect(text).toContain('>beta,color<');
  expect(text).toContain('<button>Beta</button>');
  expect(text).toContain('No blue');

  await page.route(/\/flags/, () => {});
  await page.goto('/posthog?bootstrap');
  await expect.poll(() => events('$pageview').length).toBe(1);
  await expect(output(page, 'flags')).toHaveText('[true,true,"red",{"text":"Early"}]');
});

test('shows a feature and reports it once', async ({ page }) => {
  await page.goto('/posthog');
  await expect(page.getByText('No blue')).toBeHidden();
  await expect(page.getByText('Off', { exact: true })).toBeVisible();
  const feature = page.locator('div.feature');
  await expect(feature).toHaveText('Payload blue');
  await expect.poll(() => events('$feature_view').length).toBe(1);
  expect(events('$feature_view')[0].properties).toMatchObject({
    feature_flag: 'color',
    feature_flag_variant: 'blue',
    $set: { '$feature_view/color': 'blue' }
  });

  for (let i = 0; i < 2; i++) await click(page, 'Payload blue');
  await click(page, 'Beta');
  await expect(output(page, 'clicks')).toHaveText('2');
  await click(page, 'Capture');
  await expect.poll(() => events('Click').length).toBe(1);
  await expect(output(page, 'log')).toContainText('$feature_view,$feature_interaction,Click');
  expect(events('$feature_interaction').map(({ properties }) => properties.feature_flag)).toEqual(['color']);
  expect(events('$feature_view')).toHaveLength(1);

  flags = { color: 'green' };
  await click(page, 'Identify');
  await expect(feature).toBeHidden();
  await expect(page.getByText('No blue')).toBeVisible();
});

test('reports each flag of a feature once', async ({ page }) => {
  await page.goto('/posthog/next');
  const seen = () => events('$feature_view').map(({ properties }) => properties.feature_flag);
  await expect.poll(seen).toEqual(['color']);
  await click(page, 'Swap');
  await expect.poll(seen).toEqual(['color', 'beta']);
  await click(page, 'Swap');
  await expect(page.getByText('Feature color')).toBeVisible();
  await click(page, 'Capture');
  await expect.poll(() => events('Click').length).toBe(1);
  await expect(output(page, 'log')).toContainText('Click');
  expect(seen()).toEqual(['color', 'beta']);
});

test('reports what the visitor has seen, once', async ({ page }) => {
  await page.goto('/posthog');
  await expect(output(page, 'flags')).toHaveText(LOADED);
  await expect.poll(() => events('$pageview').length).toBe(1);
  expect(events('$element_viewed')).toEqual([]);

  const seen = () =>
    events('$element_viewed').map(({ properties: { element_name, child_index, place } }) => [
      element_name,
      child_index,
      place
    ]);
  await page.locator('#banner').scrollIntoViewIfNeeded();
  await expect.poll(seen).toEqual([['banner', undefined, 'end']]);

  await page.locator('#list').scrollIntoViewIfNeeded();
  await expect.poll(() => seen().length).toBe(3);
  await click(page, 'Add');
  await page.getByText('Three').scrollIntoViewIfNeeded();
  await expect.poll(() => seen().length).toBe(4);
  await page.locator('#banner').scrollIntoViewIfNeeded();
  await page.locator('#list').scrollIntoViewIfNeeded();
  await click(page, 'Capture');
  await expect.poll(() => events('Click').length).toBe(1);
  expect(seen().slice(1)).toEqual([0, 1, 2].map((index) => ['list', index, undefined]));
});

test('keeps and sends nothing before the consent', async ({ page, context }) => {
  await page.goto('/posthog?consent&early');
  await expect(output(page, 'flags')).toHaveText(LOADED);
  await click(page, 'Capture');
  const kept = async () => [
    ...(await context.cookies()).map(({ name }) => name),
    ...(await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]))
  ];
  expect(await kept()).toEqual([]);
  expect(sent).toEqual([]);

  await click(page, 'Accept');
  await click(page, 'Capture');
  await expect.poll(() => events('Click').length).toBe(1);
  expect(events('First', '$pageview')).toEqual([]);
  expect(await kept()).not.toEqual([]);

  // The choice holds for the next visit
  await page.goto('/posthog?consent');
  await expect.poll(() => events('$pageview').length).toBe(1);
});

test('takes over new options, and starts only once', async ({ page }) => {
  await page.goto('/posthog');
  await expect(output(page, 'flags')).toHaveText(LOADED);
  await click(page, 'Toggle');
  await expect(output(page, 'flags')).toBeHidden();
  await click(page, 'Capture');
  await click(page, 'Toggle');
  await expect(output(page, 'flags')).toHaveText(LOADED);
  await click(page, 'Capture');
  await click(page, 'Other host');
  await click(page, 'Capture');
  await expect
    .poll(() => events('Click').map(({ host }) => host))
    .toEqual(['posthog.example.com', 'posthog.example.com', 'other.example.com']);
  expect(warnings.filter((text) => /posthog/i.test(text))).toEqual([]);

  // JSON has no regular expressions, so a comparison as text can miss them
  await click(page, 'Allow');
  await click(page, 'Capture');
  await expect
    .poll(() => events('Click').map(({ properties }) => properties.autocapture))
    .toEqual(['/nothing/', '/nothing/', '/nothing/', '/everything/']);
});

test('works with a client of the page', async ({ page }) => {
  await page.goto('/posthogClient');
  await expect(output(page, 'flags')).toHaveText(LOADED);
  await click(page, 'Capture');
  await expect.poll(() => events('Click').length).toBe(1);
  expect(events('Click')[0].properties.id).toBe(events('Click')[0].properties.distinct_id);

  // The flags of the last visit are there while the page takes over the HTML of the server
  await page.reload();
  await expect(output(page, 'flags')).toHaveText(LOADED);
});

test('does nothing without a key', async ({ page }) => {
  await page.goto('/posthog?noKey&early');
  await expect(output(page, 'flags')).toHaveText(UNKNOWN);
  await click(page, 'Capture');
  expect(warnings.filter((text) => text.includes('PostHogProvider'))).toHaveLength(1);
  expect(hosts).toEqual([]);
});

test('says that there is no provider', async ({ page }) => {
  await page.goto('/posthog?noProvider');
  await click(page, 'Capture');
  expect(warnings.filter((text) => text.includes('PostHog has not been initialized'))).toHaveLength(2);
  expect(hosts).toEqual([]);
});

test('does not disturb the page when a content blocker stops the requests', async ({ page }) => {
  await page.route(
    (url) => url.hostname.endsWith('example.com'),
    (route) => route.abort()
  );
  await page.goto('/posthog?early');
  await click(page, 'Capture');
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByRole('heading')).toHaveText('Next');
  await expect(output(page, 'flags')).toHaveText(UNKNOWN);
});

test('does not disturb the page when the library cannot be loaded', async ({ page }) => {
  let fails = true;
  await routeLibrary(page, (route) => (fails ? route.abort() : route.continue()));
  const reported = page.waitForEvent('console', (entry) => entry.text().includes('posthog-js could not be loaded'));
  await page.goto('/posthog');
  await reported;
  await click(page, 'Capture');
  await expect(output(page, 'flags')).toHaveText(UNKNOWN);
  expect(hosts).toEqual([]);

  // With other options the provider tries again
  fails = false;
  await click(page, 'Other host');
  await expect(output(page, 'flags')).toHaveText(LOADED);
  await click(page, 'Capture');
  await expect.poll(() => events('Click').length).toBe(1);
});
