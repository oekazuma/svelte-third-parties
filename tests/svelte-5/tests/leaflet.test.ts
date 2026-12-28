import type { Icon, Map, Marker } from 'leaflet';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

declare global {
  interface Window {
    map: Map;
    late: Map;
    marker: Marker;
    same: boolean;
  }
}

const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://tiles.example/**', (route) => route.fulfill({ contentType: 'image/png', body: pixel }));
});
test.afterEach(() => expect(errors).toEqual([]));

const container = (page: Page) => page.locator('#map');
const tiles = (page: Page) => container(page).locator('img.leaflet-tile');
const pin = (page: Page) => page.getByAltText('Tokyo');
const popup = (page: Page) => container(page).locator('.leaflet-popup');
const press = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).evaluate((button) => (button as HTMLButtonElement).click());
const log = async (page: Page) => ((await page.locator('output').textContent()) ?? '').split(', ').filter(Boolean);
const view = (page: Page) =>
  page.evaluate(() => {
    const { lat, lng } = window.map.getCenter();
    return [Number(lat.toFixed(3)), Number(lng.toFixed(3)), window.map.getZoom()];
  });
const settled = (page: Page) => page.waitForTimeout(600);

const open = async (page: Page) => {
  await page.goto('/leaflet');
  await container(page).scrollIntoViewIfNeeded();
  await expect(pin(page)).toBeVisible();
  await expect(tiles(page).first()).toBeVisible();
};

test('loads Leaflet when the map comes near the viewport', async ({ page, request }) => {
  const html = await (await request.get('/leaflet')).text();
  expect(html).toContain('The map is loading');
  expect(html).toMatch(/<div[^>]* id="map"[^>]* role="region"[^>]*>|<div[^>]* role="region"[^>]* id="map"[^>]*>/);

  await page.goto('/leaflet');
  await settled(page);
  await expect(container(page)).toHaveText('The map is loading');
  expect(await log(page)).toEqual([]);

  await container(page).scrollIntoViewIfNeeded();
  await expect(tiles(page).first()).toBeVisible();
  await expect(container(page)).not.toContainText('The map is loading');
  await expect(page.getByRole('region', { name: 'Stations' })).toHaveClass(/(^| )mine( |$)/);
  expect(await log(page)).toEqual(['load', 'ready', 'pin added']);
  expect(await view(page)).toEqual([35.68, 139.76, 12]);
});

test('shows the default pin, an own image and a snippet', async ({ page }) => {
  await open(page);
  for (const [name, width] of [
    ['Tokyo', 25],
    ['Own', 30]
  ] as const) {
    await expect(page.getByAltText(name)).toHaveCSS('width', `${width}px`);
    expect(await page.getByAltText(name).evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  }

  // Folders and images of the page keep working, also those that it sets later
  const urls = await page.evaluate(() => {
    const Default = window.marker.options.icon!.constructor as typeof Icon.Default;
    const url = (icon = new Default()) => icon.createIcon().getAttribute('src');
    const folder = url(new Default({ imagePath: '/one/' }));
    Default.mergeOptions({ iconUrl: '/own.png', iconRetinaUrl: '/own.png' });
    const image = url();
    Default.mergeOptions({ iconUrl: 'marker-icon.png', iconRetinaUrl: 'marker-icon.png', imagePath: '/all/' });
    return [folder, image, url()];
  });
  expect(urls).toEqual([expect.stringMatching(/^\/one\/marker-icon(-2x)?\.png$/), '/own.png', '/all/marker-icon.png']);

  const distance = () =>
    page.getByTestId('price').evaluate((price) => {
      const { x, y, width, height } = price.getBoundingClientRect();
      const corner = window.map.getContainer().getBoundingClientRect();
      const point = window.map.latLngToContainerPoint([35.66, 139.7]);
      return Math.max(Math.abs(x + width / 2 - corner.x - point.x), Math.abs(y + height / 2 - corner.y - point.y));
    });
  expect(await distance()).toBeLessThan(1.5);
  await press(page, 'Label');
  await expect(page.getByTestId('price')).toHaveText('Sold out, sorry');
  expect(await distance()).toBeLessThan(1.5);

  // The element that takes the clicks and the focus covers the content
  const icon = page.locator('.leaflet-marker-icon', { has: page.getByTestId('price') });
  const box = (await icon.boundingBox())!;
  const content = (await page.getByTestId('price').boundingBox())!;
  expect(Math.abs(box.x - content.x)).toBeLessThan(1);
  expect(Math.abs(box.width - content.width)).toBeLessThan(1);
  await expect(icon).toHaveAttribute('title', 'Price');
});

test('renders the content of a popup only while it is open', async ({ page }) => {
  await open(page);
  await expect(page.getByText('Notes')).toHaveCount(0);
  await pin(page).click();
  await expect(popup(page).getByText('Notes')).toBeVisible();
  // The page has the last word about the style
  await expect(popup(page).locator('.leaflet-popup-content')).toHaveCSS('margin', '4px');

  // Leaflet fades it out, and it must not shrink meanwhile. In one step, because the fading takes only 200 milliseconds
  const fading = await popup(page).evaluate(async (popup) => {
    popup.querySelector<HTMLElement>('.leaflet-popup-close-button')!.click();
    await new Promise((resolve) => setTimeout(resolve));
    return popup.textContent;
  });
  expect(fading).toContain('Notes');
  await expect(popup(page)).toHaveCount(0);
  await expect.poll(() => log(page)).toEqual(['load', 'ready', 'pin added', 'notes in', 'popup closed', 'notes out']);

  await pin(page).focus();
  await page.keyboard.press('Enter');
  await expect(popup(page).getByText('Notes')).toBeVisible();
  await press(page, 'Pin');
  await expect(popup(page)).toHaveCount(0);
  await press(page, 'Pin');
  await press(page, 'Open popup');
  await expect(popup(page).getByText('Notes')).toBeVisible();
});

test('a popup follows its content without taking the focus away', async ({ page }) => {
  await open(page);
  await pin(page).click();
  const input = popup(page).getByLabel('Text');
  await settled(page);
  const before = (await popup(page).boundingBox())!;
  await input.click();
  await page.keyboard.type('hello');
  await expect(input).toHaveValue('hello');
  await expect(input).toBeFocused();
  await settled(page);
  const after = (await popup(page).boundingBox())!;
  expect(after.height).toBeGreaterThan(before.height + 80);
  const top = (await container(page).boundingBox())!.y;
  expect(after.y).toBeGreaterThanOrEqual(top);

  await popup(page).getByRole('button', { name: 'Widen' }).click();
  await expect
    .poll(async () => {
      const wide = (await page.getByTestId('wide').boundingBox())!;
      const box = (await popup(page).boundingBox())!;
      return wide.x >= box.x && wide.x + wide.width <= box.x + box.width;
    })
    .toBe(true);
  await popup(page).getByRole('button', { name: 'Widen' }).click();
  await expect.poll(async () => (await popup(page).boundingBox())!.width).toBeLessThan(before.width + 2);
});

test('opens the popup and the tooltip of a snippet beside it', async ({ page }) => {
  await open(page);
  const price = (await page.getByTestId('price').boundingBox())!;
  const tooltip = page.locator('.leaflet-tooltip', { has: page.getByTestId('price-tooltip') });
  await expect.poll(async () => (await tooltip.boundingBox())!.x).toBeGreaterThanOrEqual(price.x + price.width - 1);
  await press(page, 'Label');
  await expect
    .poll(async () => {
      const { x, width } = (await page.getByTestId('price').boundingBox())!;
      return width > price.width + 20 && (await tooltip.boundingBox())!.x >= x + width - 1;
    })
    .toBe(true);
  await page.getByTestId('price').click();
  await expect(page.getByTestId('price-popup')).toBeVisible();
  await settled(page);
  const box = (await popup(page).boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual((await page.getByTestId('price').boundingBox())!.y + 1);
});

test('shows a tooltip on hover, with content that changes', async ({ page }) => {
  await open(page);
  await expect(page.getByText('Tokyo station')).toHaveCount(0);
  await pin(page).hover();
  const tooltip = page.getByRole('tooltip').filter({ hasText: 'Tokyo station, ¥ 1,200' });
  await expect(tooltip).toBeVisible();
  const left = (await tooltip.boundingBox())!.x;
  await press(page, 'Label');
  await expect(page.getByRole('tooltip').filter({ hasText: 'Tokyo station, Sold out, sorry' })).toBeVisible();
  await settled(page);
  expect(
    Math.abs((await page.getByRole('tooltip').filter({ hasText: 'Sold out' }).boundingBox())!.x - left)
  ).toBeLessThan(2);
  await page.mouse.move(0, 0);
  await expect(page.getByText('Tokyo station')).toHaveCount(0);
});

test('lets the visitor drag a pin while the page writes the position back', async ({ page }) => {
  await open(page);
  const start = (await pin(page).boundingBox())!;
  await page.mouse.move(start.x + 12, start.y + 20);
  await page.mouse.down();
  for (let step = 1; step <= 10; step++) await page.mouse.move(start.x + 12 + step * 10, start.y + 20 + step * 5);
  await page.mouse.up();
  const end = (await pin(page).boundingBox())!;
  expect([Math.round(end.x - start.x), Math.round(end.y - start.y)]).toEqual([100, 50]);
  expect((await log(page)).at(-1)).toBe('dragend');

  await press(page, 'Move pin');
  expect(await page.evaluate(() => window.marker.getLatLng())).toEqual({ lat: 35.69, lng: 139.77 });
  await press(page, 'Pin options');
  await expect(pin(page)).toHaveCSS('opacity', '0.3');
  expect(await page.evaluate(() => [window.marker.dragging?.enabled(), window.marker.options.zIndexOffset])).toEqual([
    false,
    1000
  ]);
  expect(await page.evaluate(() => window.marker.getLatLng())).toEqual({ lat: 35.69, lng: 139.77 });
});

test('follows the center, the zoom and the bounds', async ({ page }) => {
  await open(page);
  await press(page, 'Move');
  await expect.poll(() => view(page)).toEqual([35.6, 139.7, 12]);

  await page.evaluate(() => window.map.setView([35.5, 139.5], 12, { animate: false }));
  await press(page, 'Same place');
  await settled(page);
  expect(await view(page)).toEqual([35.5, 139.5, 12]);
  // A new zoom does not bring back the place that the visitor has left
  await press(page, 'Zoom');
  await expect.poll(() => view(page)).toEqual([35.5, 139.5, 14]);
  await expect.poll(async () => (await log(page)).at(-1)).toBe('zoomend 14');

  await press(page, 'Move and zoom');
  await expect.poll(() => view(page)).toEqual([36, 140, 9]);
  await press(page, 'Bounds');
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.map.getBounds().contains([
          [34, 135],
          [36, 140]
        ])
      )
    )
    .toBe(true);
});

test('follows the size and the classes of its element', async ({ page }) => {
  await open(page);
  const before = await tiles(page).count();
  await press(page, 'Grow');
  await expect.poll(() => tiles(page).count()).toBeGreaterThan(before);
  await press(page, 'Look');
  await expect(container(page)).toHaveClass(/(^| )other( |$)/);
  await expect(container(page)).not.toHaveClass(/(^| )mine( |$)/);
  await expect(container(page)).toHaveClass(/(^| )leaflet-container( |$)/);
  await expect(container(page)).toHaveCSS('overflow', 'hidden');
});

test('follows the options of the tiles and the controls', async ({ page }) => {
  await open(page);
  const layer = container(page).locator('.leaflet-tile-pane .leaflet-layer');
  const attribution = container(page).locator('.leaflet-control-attribution');
  await expect(tiles(page).first()).toHaveAttribute('src', /tiles\.example\/a\//);
  await expect(layer).toHaveCSS('opacity', '0.5');
  await expect(layer).toHaveCSS('z-index', '3');
  await expect(attribution).toHaveText('Tiles A');
  await expect(container(page).locator('.leaflet-control-scale-line')).toHaveCount(1);
  await expect(container(page).locator('.leaflet-bottom.leaflet-right .leaflet-control-zoom')).toBeVisible();

  await press(page, 'Tiles');
  await expect(tiles(page).first()).toHaveAttribute('src', /tiles\.example\/b\//);
  await press(page, 'Tile options');
  await expect(layer).toHaveCSS('opacity', '1');
  await expect(layer).toHaveCSS('z-index', '5');
  await expect(attribution).toHaveText('Tiles B');
  await press(page, 'Corner');
  await expect(container(page).locator('.leaflet-control-zoom')).toHaveCount(1);
  await expect(container(page).locator('.leaflet-top.leaflet-left .leaflet-control-zoom')).toBeVisible();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(async () => (await log(page)).at(-1)).toBe('zoomend 13');
});

test('opens a popup at a place, again at another one', async ({ page }) => {
  await open(page);
  await press(page, 'Place');
  await expect(page.getByTestId('place')).toBeVisible();
  await popup(page).getByRole('button', { name: 'Close popup' }).click();
  await expect(popup(page)).toHaveCount(0);
  await press(page, 'Other place');
  await expect(page.getByTestId('place')).toBeVisible();
});

test('passes the events of the map to the current handlers', async ({ page }) => {
  await open(page);
  const click = (button: 'left' | 'right') => container(page).click({ position: { x: 40, y: 40 }, button });
  await click('left');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('map click');
  await press(page, 'Ignore clicks');
  await click('left');
  await click('right');
  await expect.poll(async () => (await log(page)).slice(-3)).toEqual(['pin added', 'map click', 'contextmenu true']);
});

test('leaves nothing behind and comes back', async ({ page }) => {
  await open(page);
  await pin(page).click();
  await expect(popup(page)).toBeVisible();
  await press(page, 'Toggle');
  await expect(page.locator('[class*=leaflet]')).toHaveCount(0);
  expect(await page.evaluate(() => window.map)).toBeUndefined();
  await press(page, 'Toggle');
  await expect(pin(page)).toBeVisible();

  await press(page, 'Grow');
  await page.getByRole('link', { name: 'Top' }).click();
  await expect(page.getByRole('heading', { name: 'Top' })).toBeVisible();
  await settled(page);
  await page.goBack();
  await container(page).scrollIntoViewIfNeeded();
  await expect(pin(page)).toBeVisible();
});

test('works with objects of Leaflet and with the default pin of the page', async ({ page }) => {
  await page.goto('/leafletObjects');
  await expect(page.getByAltText('Default')).toHaveCount(2);
  for (const marker of await page.getByAltText('Default').all())
    await expect(marker).toHaveAttribute('src', /name=page/);
  await expect(page.getByAltText('Icon').first()).toHaveAttribute('src', /name=icon/);
  await expect(page.locator('.div').first()).toHaveText('div');
  expect(await page.evaluate(() => window.same)).toBe(true);
});

test('shows a place that comes later, and lets the page write it back', async ({ page }) => {
  await page.goto('/leafletObjects');
  await expect(page.getByAltText('Default')).toHaveCount(2);
  await expect(page.getByAltText('Late')).toHaveCount(0);
  await press(page, 'Find');
  await expect(page.getByAltText('Late')).toBeVisible();
  await expect(page.getByText('Open from the start')).toBeVisible();

  await page.getByRole('button', { name: 'Zoom in' }).first().click();
  await expect(page.locator('output')).toContainText('"zoom":6');
  const box = (await page.locator('.leaflet-container').first().boundingBox())!;
  await page.mouse.move(box.x + 200, box.y + 150);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 100, { steps: 5 });
  await page.mouse.up();
  const written = async () => JSON.parse((await page.locator('output').textContent())!);
  await expect(async () => {
    const { place, zoom } = await written();
    expect([place, zoom]).toEqual(await page.evaluate(() => [{ ...window.map.getCenter() }, window.map.getZoom()]));
    expect(place.lng).toBeGreaterThan(10.5);
  }).toPass();
  const before = await written();
  await settled(page);
  expect(await written()).toEqual(before);
});

test('goes from the options of an icon to a snippet', async ({ page }) => {
  await page.goto('/leafletChanges');
  await expect(page.getByAltText('Image')).toBeVisible();
  await press(page, 'Own');
  await expect(page.getByTestId('label')).toHaveCount(2);
  for (const [index, lng] of [0, 40].entries()) {
    const icon = page.locator('.leaflet-marker-icon', { has: page.getByTestId('label') }).nth(index);
    const distance = await icon.evaluate((icon, lng) => {
      const { x, y, width, height } = icon.firstElementChild!.getBoundingClientRect();
      const corner = window.map.getContainer().getBoundingClientRect();
      const point = window.map.latLngToContainerPoint([0, lng]);
      return Math.max(Math.abs(x + width / 2 - corner.x - point.x), Math.abs(y + height / 2 - corner.y - point.y));
    }, lng);
    expect(distance).toBeLessThan(1.5);
  }

  await page
    .locator('.leaflet-marker-icon', { has: page.getByTestId('label') })
    .nth(1)
    .focus();
  await expect(page.getByRole('tooltip')).toHaveText('Tip');
});

test('renders the content of a popup that comes after it has opened', async ({ page }) => {
  await page.goto('/leafletChanges');
  await expect(popup(page)).toHaveCount(1);
  await press(page, 'Load');
  await expect(popup(page).getByText('Loaded')).toBeVisible();
});

test('a map in a popup has popups of its own', async ({ page }) => {
  await page.goto('/leafletChanges');
  await page.getByAltText('Outer').click();
  await expect(page.locator('.leaflet-container .leaflet-container').getByTestId('inner')).toBeVisible();
});

test('shows a place that comes after a zoom', async ({ page }) => {
  await page.goto('/leafletChanges');
  await expect.poll(() => page.evaluate(() => window.late?.getZoom())).toBe(5);
  await press(page, 'Find');
  await expect
    .poll(() => page.evaluate(() => [{ ...window.late.getCenter() }, window.late.getZoom()]).catch(String))
    .toEqual([{ lat: 10, lng: 20 }, 5]);
});
