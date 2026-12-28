import type { FeatureGroup, Map, Polyline } from 'leaflet';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

declare global {
  interface Window {
    shapes: Map;
    images: Map;
    layers: Map;
    line: Polyline;
    group: FeatureGroup;
  }
}

const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

let errors: string[];
let maps: URL[];
test.beforeEach(async ({ page }) => {
  errors = [];
  maps = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://tiles.example/**', (route) => route.fulfill({ contentType: 'image/png', body: pixel }));
  await page.route('https://wms.example/**', (route) => {
    maps.push(new URL(route.request().url()));
    return route.fulfill({ contentType: 'image/png', body: pixel });
  });
  await page.goto('/leafletLayers');
  await expect(page.locator('#shapes path.circle')).toBeVisible();
});
test.afterEach(() => expect(errors).toEqual([]));

const press = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).evaluate((button) => (button as HTMLButtonElement).click());
const log = async (page: Page) => ((await page.locator('output').textContent()) ?? '').split(', ').filter(Boolean);
const width = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => element.getBoundingClientRect().width);
const popup = (page: Page, map: string) => page.locator(`#${map} .leaflet-popup`);
/** Playwright would scroll the map into the middle of the window, and a click on a shape needs no more than the event. */
const click = (page: Page, selector: string) => page.locator(selector).click({ force: true });

test('draws shapes and follows their props', async ({ page }) => {
  const circle = page.locator('#shapes path.circle');
  await expect(circle).toHaveAttribute('stroke', 'red');
  await expect(circle).toHaveAttribute('stroke-dasharray', '4,2');
  await press(page, 'Dash');
  await expect(circle).toHaveAttribute('stroke-dasharray', '4,2,8');
  const sources = page.locator('#shapes .leaflet-control-attribution');
  await expect(sources).toContainText('First source');
  await press(page, 'Source');
  await expect(sources).toContainText('Second source');
  await expect(sources).not.toContainText('First source');
  const before = await width(page, '#shapes path.circle');
  await press(page, 'Circle');
  await expect(circle).toHaveAttribute('stroke', 'blue');
  // An option that the page takes away goes back to the default
  await expect(circle).not.toHaveAttribute('stroke-dasharray');
  await expect(sources).not.toContainText('source');
  expect(await width(page, '#shapes path.circle')).toBeGreaterThan(before * 1.8);
  expect(await log(page)).toEqual(['move']);
  await press(page, 'Same circle');
  expect(await log(page)).toEqual(['move']);

  await expect(page.locator('#shapes path.dot')).toHaveAttribute('stroke', 'green');
  expect(await width(page, '#shapes path.dot')).toBeLessThan(26);
  const rectangle = await width(page, '#shapes path.rectangle');
  await press(page, 'Corner');
  expect(await width(page, '#shapes path.dot')).toBeGreaterThan(55);
  expect(await width(page, '#shapes path.rectangle')).toBeGreaterThan(rectangle * 2);
  await expect(page.locator('#shapes .leaflet-tooltip', { hasText: 'Dot' })).toBeVisible();

  expect(await page.evaluate(() => window.line.getLatLngs().length)).toBe(2);
  await press(page, 'Point');
  expect(await page.evaluate(() => window.line.getLatLngs().length)).toBe(3);
  await expect(page.locator('#shapes path.line')).toHaveAttribute('d', /^M\S+ \S+L\S+ \S+L\S+ \S+$/);
});

test('opens the popup of a shape where the visitor clicks', async ({ page }) => {
  await click(page, '#shapes path.circle');
  await expect(popup(page, 'shapes').getByText('Circle')).toBeVisible();
  expect(await log(page)).toEqual(['circle']);
});

test('gives the shapes of a group its look, its events and its popup', async ({ page }) => {
  const area = page.locator('#shapes path.area');
  await expect(area).toHaveAttribute('stroke', 'purple');
  await press(page, 'More');
  await expect(page.locator('#shapes path.later')).toHaveAttribute('stroke', 'orange');
  await expect(page.locator('#shapes path.last')).toHaveAttribute('stroke', 'purple');
  await press(page, 'Look');
  await expect(area).toHaveAttribute('stroke', 'teal');
  await expect(page.locator('#shapes path.last')).toHaveAttribute('stroke', 'teal');
  await expect(page.locator('#shapes path.later')).toHaveAttribute('stroke', 'orange');
  await expect(page.locator('#shapes path.later')).toHaveAttribute('stroke-width', '1');
  expect(await page.evaluate(() => window.group.getLayers().length)).toBe(3);

  await click(page, '#shapes path.area');
  await expect(popup(page, 'shapes').getByText('Group')).toBeVisible();
  expect(await log(page)).toEqual(['group']);
});

test('shows GeoJSON that comes later, and styles it with state', async ({ page }) => {
  const features = page.locator('#shapes path.feature');
  const tooltip = page.locator('#shapes .leaflet-tooltip', { hasText: 'Areas' });
  await expect(tooltip).toHaveCount(0);
  await press(page, 'Data');
  await expect(features).toHaveCount(2);
  await expect(tooltip).toBeVisible();
  await expect(features.nth(0)).toHaveAttribute('stroke', 'blue');
  // `onEachFeature` comes after `style`
  await expect(features.nth(1)).toHaveAttribute('stroke', 'black');
  await expect(page.locator('#shapes img.leaflet-marker-icon')).toHaveCount(1);

  await features.nth(0).dispatchEvent('click', { bubbles: true });
  await expect(features.nth(0)).toHaveAttribute('stroke', 'red');
  // `style` has changed, and Leaflet starts anew with it
  await expect(features.nth(1)).toHaveAttribute('stroke', 'blue');
  await expect(popup(page, 'shapes')).toContainText('Feature First');

  await press(page, 'Other data');
  await expect(features).toHaveCount(1);
  // The tooltip moves to the middle of the new data
  await expect
    .poll(async () => {
      const [label, area] = [await tooltip.boundingBox(), await features.boundingBox()];
      return label && area && Math.abs(label.x + label.width - (area.x + area.width / 2));
    })
    .toBeLessThan(15);
  await expect(features).toHaveAttribute('stroke', 'blue');
  await expect(page.locator('#shapes img.leaflet-marker-icon')).toHaveCount(0);
  await press(page, 'Select');
  await expect(features).toHaveAttribute('stroke', 'red');
});

test('covers an area with an image, a video and SVG', async ({ page }) => {
  const image = page.locator('#images').getByAltText('Plan');
  const drawing = page.locator('#images svg.drawing');
  const size = (await drawing.boundingBox())!;
  await expect(drawing).toHaveCSS('opacity', '0.5');
  await expect(drawing).toHaveCSS('z-index', '3');
  await expect(page.locator('#images video')).toHaveCSS('z-index', '2');
  await expect(image).toHaveCSS('opacity', '0.5');
  await expect(image).toHaveAttribute('src', /red/);
  const before = (await image.boundingBox())!;
  await press(page, 'Image');
  await expect(image).toHaveCSS('opacity', '1');
  await expect(image).toHaveAttribute('src', /blue/);
  const after = (await image.boundingBox())!;
  expect(after.width).toBeCloseTo(before.width, 0);
  expect(after.height).toBeGreaterThan(before.height + 20);
  await image.click({ force: true });
  await expect(popup(page, 'images').getByText('Image')).toBeVisible();

  const content = page.locator('#images svg[viewBox="0 0 10 10"]');
  await expect(content).toHaveClass(/light/);
  await expect(drawing).toHaveCSS('opacity', '1');
  expect((await drawing.boundingBox())!.width).toBeCloseTo(size.width, 0);
  expect((await drawing.boundingBox())!.height).toBeGreaterThan(size.height + 20);
  await drawing.dispatchEvent('click', { bubbles: true });
  expect(await log(page)).toEqual(['drawing blue']);
  const rect = page.getByTestId('rect');
  await expect(rect).toHaveAttribute('fill', 'blue');
  expect((await rect.boundingBox())!.width).toBeCloseTo((await drawing.boundingBox())!.width, 0);
  await press(page, 'More');
  await expect(drawing.getByTestId('circle')).toBeVisible();
  // The classes, the place and the size are those of Leaflet
  const now = await drawing.boundingBox();
  await press(page, 'Tone');
  await expect(content).toHaveClass(/dark/);
  await expect(drawing).toHaveClass(/leaflet-image-layer.*leaflet-interactive/);
  expect(await drawing.boundingBox()).toEqual(now);
});

test('plays a video and stops it', async ({ page }) => {
  // The browsers of Playwright have no real video
  const calls = await page.locator('#images video').evaluate((video: HTMLVideoElement) => {
    const calls: string[] = [];
    Object.assign(video, { play: async () => calls.push('play'), pause: () => calls.push('pause') });
    return Object.assign(window, { calls }).calls;
  });
  expect(calls).toEqual([]);
  await expect(page.locator('#images video')).toHaveJSProperty('muted', true);
  await press(page, 'Play');
  await press(page, 'Play');
  expect(await page.evaluate(() => (window as unknown as { calls: string[] }).calls)).toEqual(['play', 'pause']);

  const url = () => page.locator('#images video').evaluate((video: HTMLVideoElement) => video.src);
  await press(page, 'Video');
  expect(await url()).toBe('https://videos.example/b.mp4');
  await press(page, 'Video');
  expect(await url()).toBe('https://videos.example/a.mp4');
});

test('asks a WMS server for the current parameters', async ({ page }) => {
  await expect.poll(() => maps.length).toBeGreaterThan(0);
  const names = ['map', 'layers', 'format', 'transparent', 'time', 'service', 'srs'];
  const last = () => names.map((name) => maps.at(-1)!.searchParams.get(name));
  expect(last()).toEqual(['a', 'roads', 'image/png', 'true', '2026-01-01', 'WMS', 'EPSG:3857']);
  // Nothing of the component itself
  expect([...maps[0].searchParams.keys()].sort()).toEqual(
    [...names, 'styles', 'request', 'version', 'width', 'height', 'bbox'].sort()
  );
  await press(page, 'Time');
  await expect.poll(last).toEqual(['a', 'roads', 'image/png', 'true', '2026-02-02', 'WMS', 'EPSG:3857']);
  await press(page, 'WMS');
  await expect.poll(last).toEqual(['a', 'rivers', 'image/png', 'true', '2026-02-02', 'WMS', 'EPSG:3857']);
  await press(page, 'No time');
  await expect.poll(last).toEqual(['a', 'rivers', 'image/png', 'true', null, 'WMS', 'EPSG:3857']);
  await press(page, 'Server');
  await expect.poll(last).toEqual(['b', 'lakes', 'image/png', 'true', null, 'WMS', 'EPSG:3857']);
  // The new server never gets the parameters for the former one
  const toNew = maps.filter(({ searchParams }) => searchParams.get('map') === 'b');
  expect(new Set(toNew.map(({ searchParams }) => searchParams.get('layers')))).toEqual(new Set(['lakes']));
});

test('lets the visitor choose layers', async ({ page }) => {
  const control = page.locator('#layers .leaflet-control-layers');
  const tiles = (name: string) => page.locator(`#layers img.leaflet-tile[src*="/${name}/"]`);
  await expect(tiles('light').first()).toBeAttached();
  await expect(tiles('dark')).toHaveCount(0);
  await expect(page.locator('#layers path.jam')).toHaveCount(0);
  await expect(page.getByText('Label of the traffic')).toHaveCount(0);
  expect(await log(page)).toEqual([]);

  await press(page, 'Collapse');
  await page.locator('#layers').click({ position: { x: 300, y: 380 } });
  await expect(control).toHaveClass(/expanded/);
  await expect(control.getByRole('radio')).toHaveCount(2);
  await expect(control.getByRole('radio', { name: 'Light' })).toBeChecked();
  await control.getByRole('checkbox', { name: 'Traffic' }).click();
  await expect(page.locator('#layers path.jam')).toBeVisible();
  await expect(page.getByText('Label of the traffic')).toBeVisible();
  await press(page, 'Same traffic');
  await expect(page.locator('#layers path.jam')).toBeVisible();
  await page.locator('#layers').getByAltText('Jam').click();
  await expect(popup(page, 'layers').getByText('Slow')).toBeVisible();
  await control.getByRole('radio', { name: 'Dark' }).click();
  await expect(tiles('dark').first()).toBeAttached();
  await expect(tiles('light')).toHaveCount(0);
  expect(await log(page)).toEqual(['+Traffic', 'base Dark']);

  // The page changes the layer that the visitor has turned off
  await press(page, 'Tiles');
  await expect(control.getByRole('radio', { name: 'Light' })).not.toBeChecked();
  await expect(tiles('other')).toHaveCount(0);
  await press(page, 'No light');
  await expect(control.getByRole('radio')).toHaveCount(1);

  await press(page, 'Traffic');
  await expect(page.locator('#layers path.jam')).toBeVisible();
  await press(page, 'Traffic');
  await expect(page.locator('#layers path.jam')).toHaveCount(0);
  await expect(page.getByText('Label of the traffic')).toHaveCount(0);
  await expect(control.getByRole('checkbox', { name: 'Traffic' })).not.toBeChecked();
  await press(page, 'Collapse');
  await expect(control).not.toHaveClass(/expanded/);
});

test('puts layers into a pane, also when it comes back', async ({ page }) => {
  const pane = page.locator('#layers .leaflet-labels-pane');
  for (let i = 0; i < 2; i += 1) {
    await expect(pane).toHaveCSS('z-index', '650');
    await expect(pane).toHaveClass(/(^| )mine( |$)/);
    await expect(pane.locator('path.label')).toBeVisible();
    await expect(pane.getByAltText('Label')).toBeVisible();
    await press(page, 'Pane');
    await expect(page.locator('#layers path.label')).toHaveCount(0);
    await expect(page.locator('#layers').getByAltText('Label')).toHaveCount(0);
    await press(page, 'Pane');
  }
});

test('leaves nothing behind when the visitor goes to another page', async ({ page }) => {
  await press(page, 'Data');
  await press(page, 'More');
  await press(page, 'Collapse');
  await click(page, '#shapes path.circle');
  await page.locator('#images').getByAltText('Plan').click({ force: true });
  // One overlay that the page shows, and a base layer that the visitor has chosen
  await press(page, 'Traffic');
  await page.locator('#layers').getByRole('radio', { name: 'Dark' }).click();
  await page.locator('#layers').getByAltText('Jam').click();
  await expect(page.locator('.leaflet-popup')).toHaveCount(3);
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page.locator('.leaflet-container')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'YouTube', exact: true })).toBeVisible();
  // Leaflet takes popups away after 200 milliseconds
  await page.waitForTimeout(300);
});

test('opens a popup in a group again at another position', async ({ page }) => {
  const note = popup(page, 'layers').getByText('Note');
  await press(page, 'Note');
  await expect(note).toBeVisible();
  await page.locator('#layers').getByRole('button', { name: 'Close popup' }).click();
  await expect(note).toHaveCount(0);
  await press(page, 'Note');
  await expect(note).toBeVisible();
});

test('keeps a layer under control that comes while the former one fades out', async ({ page }) => {
  const place = page.locator('#layers').getByAltText('Place');
  await place.click();
  await expect(page.getByText('Place 1')).toBeVisible();
  await press(page, 'Version');
  await expect(place).toHaveCount(2);
  await expect(place).toHaveCount(1);
  await press(page, 'Places');
  await expect(place).toHaveCount(0);
});

test('leaves no handler on the map when the control goes', async ({ page }) => {
  const handlers = () =>
    page.evaluate(() => (window.layers as unknown as { _events: { click?: unknown[] } })._events.click?.length ?? 0);
  const before = await handlers();
  await press(page, 'Control');
  await expect(page.locator('#layers .leaflet-control-layers')).toHaveCount(0);
  await press(page, 'Control');
  await expect(page.locator('#layers .leaflet-control-layers')).toHaveCount(1);
  expect(await handlers()).toBe(before);
});
