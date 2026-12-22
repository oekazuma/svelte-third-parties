import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

interface FakeMap {
  options: Record<string, unknown>;
  optionCalls: Record<string, unknown>[];
  bounds?: unknown;
  getCenter(): { toJSON(): { lat: number; lng: number } };
  getZoom(): number;
  moveCamera(camera: object): void;
  emit(type: string, event?: object): void;
}
type FakeWindow = Window & { maps: FakeMap[]; gm_authFailure: () => void };

/** Stands in for the Maps JavaScript API. As with the real one, `importLibrary` exists only when the callback runs. */
const fakeApi = `(() => {
  window.maps = [];
  const listeners = Symbol();
  const observable = (Base) => class extends Base {
    [listeners] = [];
    addListener(type, handler) {
      const entry = { type, handler };
      this[listeners].push(entry);
      return { remove: () => (this[listeners] = this[listeners].filter((other) => other !== entry)) };
    }
    emit(type, event) { for (const entry of this[listeners]) if (entry.type === type) entry.handler(event); }
  };
  const latLng = ({ lat, lng }) => {
    const value = typeof lat === 'function' ? { lat: lat(), lng: lng() } : { lat, lng };
    return { lat: () => value.lat, lng: () => value.lng, toJSON: () => value };
  };
  class Map extends observable(Object) {
    optionCalls = [];
    constructor(div, options) {
      super();
      this.div = div;
      this.pane = document.createElement('div');
      this.pane.dataset.map = '';
      div.append(this.pane);
      this.options = options;
      this.camera = { center: latLng(options.center), zoom: options.zoom, heading: options.heading, tilt: options.tilt };
      window.maps.push(this);
    }
    getCenter() { return this.camera.center; }
    getZoom() { return this.camera.zoom; }
    getHeading() { return this.camera.heading; }
    getTilt() { return this.camera.tilt; }
    getBounds() { return { toJSON: () => ({ north: 1, south: 0, east: 1, west: 0 }) }; }
    getMapTypeId() { return this.options.mapTypeId ?? 'roadmap'; }
    fitBounds(bounds, padding) { this.bounds = { ...bounds, padding }; }
    setOptions(options) { if (Object.keys(options).length) this.optionCalls.push(options); }
    moveCamera({ center, ...camera }) {
      Object.assign(this.camera, camera, center && { center: latLng(center) });
      setTimeout(() => this.emit('bounds_changed'));
    }
  }
  class InfoWindow extends observable(Object) {
    element = document.createElement('div');
    constructor(options) {
      super();
      this.element.role = 'dialog';
      this.header = document.createElement('div');
      const close = document.createElement('button');
      close.textContent = 'Close';
      close.onclick = () => { this.emit('closeclick'); this.close(); };
      this.element.append(this.header, options.content, close);
      this.setOptions(options);
    }
    setOptions({ headerContent, pixelOffset }) {
      this.header.replaceChildren(...(headerContent ? [headerContent] : []));
      this.element.dataset.offset = pixelOffset ? pixelOffset.width + ',' + pixelOffset.height : '';
    }
    open({ map, anchor }) {
      this.element.dataset.anchor = anchor?.title ?? '';
      map.pane.append(this.element);
    }
    close() {
      if (!this.element.isConnected) return;
      this.element.remove();
      this.emit('close');
    }
  }
  class AdvancedMarkerElement extends HTMLElement {
    #map = null;
    #content = null;
    constructor() {
      super();
      this.addEventListener('click', () => this.gmpClickable && this.dispatchEvent(new Event('gmp-click')));
    }
    set map(map) { this.#map = map; if (map) map.pane.append(this); else this.remove(); }
    get map() { return this.#map; }
    set content(content) { this.#content = content; this.replaceChildren(content ?? 'pin'); }
    get content() { return this.#content; }
    set position(position) { this.at = position && latLng(position).toJSON(); }
    get position() { return this.at; }
  }
  class PinElement extends HTMLElement {
    constructor({ background, glyphText }) {
      super();
      Object.assign(this.dataset, { background, glyphText });
    }
  }
  customElements.define('gmp-advanced-marker', AdvancedMarkerElement);
  customElements.define('gmp-pin', PinElement);
  setTimeout(() => {
    Object.assign(google.maps, {
      importLibrary: async (name) => (name === 'maps' ? { Map, InfoWindow } : { AdvancedMarkerElement, PinElement }),
      InfoWindow,
      LatLng: class { constructor(position) { return latLng(position); } },
      Size: class { constructor(width, height) { Object.assign(this, { width, height }); } },
      event: { clearInstanceListeners: (target) => (target[listeners] = []) }
    });
    google.maps.__ib__?.();
  });
})();`;

const API = 'https://maps.googleapis.com/maps/api/js?**';

test.beforeEach(({ page }) =>
  page.route(API, (route) => route.fulfill({ contentType: 'text/javascript', body: fakeApi }))
);

const apiScript = (page: Page) => page.locator('script[src^="https://maps.googleapis.com/"]');
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const log = (page: Page) => page.locator('output');

const camera = (page: Page, index = 0) =>
  page.evaluate((index) => {
    const map = (window as unknown as FakeWindow).maps[index];
    return { ...map.getCenter().toJSON(), zoom: map.getZoom() };
  }, index);

test('loads the API once and shows the map with its markers', async ({ page }) => {
  await page.goto('/googleMaps');
  await expect(log(page)).toHaveText('load');
  await expect(page.locator('[data-map]')).toHaveCount(1);
  await expect(page.getByText('Loading')).toHaveCount(0);
  await expect(page.getByTestId('map-type')).toHaveText(['roadmap', 'roadmap']);

  await expect(apiScript(page)).toHaveCount(1);
  const [src, nonce] = await apiScript(page).evaluate((script: HTMLScriptElement) => [script.src, script.nonce]);
  expect(Object.fromEntries(new URL(src).searchParams)).toEqual({
    key: 'KEY',
    language: 'ja',
    libraries: 'marker',
    loading: 'async',
    callback: 'google.maps.__ib__'
  });
  expect(nonce).toBe('abc');

  const options = await page.evaluate(() => (window as unknown as FakeWindow).maps[0].options);
  expect(options).toEqual({
    center: { lat: 35.68, lng: 139.76 },
    zoom: 12,
    mapId: 'DEMO_MAP_ID',
    colorScheme: 'LIGHT',
    gestureHandling: 'cooperative'
  });

  const pin = page.locator('gmp-pin');
  await expect(pin).toHaveAttribute('data-background', 'blue');
  await click(page, 'Count 0');
  await expect(pin).toHaveAttribute('data-background', 'red');
  await expect(pin).toHaveCount(1);
  await click(page, 'Pin marker');
  await expect(log(page)).toHaveText('load, pin GMP-ADVANCED-MARKER');
});

test('the content of a marker and of an info window stays a part of the page', async ({ page }) => {
  await page.goto('/googleMaps');
  const label = page.locator('gmp-advanced-marker .label');
  await click(page, 'Count 0');
  await expect(label.getByRole('button')).toHaveText('Count 1');

  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAttribute('data-anchor', 'Tokyo');
  await expect(dialog).toHaveAttribute('data-offset', '0,-1');
  await dialog.getByRole('button', { name: 'Count in window 1' }).click();
  await expect(label).toHaveText('Count 2 many');
  await expect(dialog).toHaveAttribute('data-offset', '0,-2');
  await click(page, 'Rename');
  await expect(dialog.locator('i')).toHaveText('Capital');

  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toHaveCount(0);
  await label.click({ position: { x: 1, y: 1 } });
  await expect(dialog).toHaveCount(1);
});

test('removes and restores markers, windows and maps', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/googleMaps');
  const markers = page.locator('gmp-advanced-marker');
  await click(page, 'Count 0');
  await expect(page.getByRole('dialog')).toHaveCount(1);

  await click(page, 'Toggle marker');
  await expect(markers).toHaveCount(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await click(page, 'Toggle marker');
  await expect(markers).toHaveCount(2);
  await expect(page.getByRole('dialog')).toHaveCount(1);

  await click(page, 'Toggle map');
  await expect(page.locator('[data-map]')).toHaveCount(0);
  await expect(page.getByTestId('map-type')).toHaveText(['no map']);
  await click(page, 'Toggle map');
  await expect(markers).toHaveCount(2);

  await page.getByRole('link', { name: 'Top' }).click();
  await expect(page.getByRole('heading', { name: 'Top' })).toBeVisible();
  await expect(markers).toHaveCount(0);
  await page.goBack();
  await expect(markers).toHaveCount(2);
  await expect(apiScript(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('follows its props without undoing what the visitor did', async ({ page }) => {
  await page.goto('/googleMaps');
  await expect(page.locator('gmp-advanced-marker')).toHaveCount(2);

  await page.evaluate(() => {
    (window as unknown as FakeWindow).maps[0].moveCamera({ center: { lat: 1, lng: 2 }, zoom: 5 });
    document
      .querySelectorAll('gmp-advanced-marker')
      .forEach((marker) => Object.assign(marker, { position: { lat: 3, lng: 4 } }));
  });
  await expect.poll(() => camera(page)).toEqual({ lat: 1, lng: 2, zoom: 5 });
  await click(page, 'Zoom in');
  await expect.poll(() => camera(page)).toEqual({ lat: 1, lng: 2, zoom: 6 });
  const pin = page.locator('gmp-advanced-marker', { has: page.locator('gmp-pin') });
  expect(await pin.evaluate((element) => (element as unknown as { gmpDraggable: boolean }).gmpDraggable)).toBe(true);
  await pin.dispatchEvent('gmp-dragend');
  await expect(log(page)).toHaveText('load, dragend 3.0');
  await click(page, 'Rename');
  const marker = page.locator('gmp-advanced-marker[title="Capital"]');
  expect(await marker.evaluate((element) => (element as unknown as { position: object }).position)).toEqual({
    lat: 3,
    lng: 4
  });

  await click(page, 'Osaka');
  await expect.poll(() => camera(page)).toEqual({ lat: 34.69, lng: 135.5, zoom: 6 });
  await click(page, 'Greedy');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as FakeWindow).maps[0].optionCalls))
    .toEqual([{ gestureHandling: 'greedy' }]);
});

test('keeps the camera, the markers and the handlers when the map is created again', async ({ page }) => {
  await page.goto('/googleMaps');
  await expect(page.locator('gmp-advanced-marker')).toHaveCount(2);
  await page.evaluate(() => (window as unknown as FakeWindow).maps[0].moveCamera({ center: { lat: 1, lng: 2 } }));
  await click(page, 'Dark');
  await expect.poll(() => page.evaluate(() => (window as unknown as FakeWindow).maps.length)).toBe(2);
  expect(await camera(page, 1)).toEqual({ lat: 1, lng: 2, zoom: 12 });
  await expect(page.locator('[data-map]')).toHaveCount(1);
  await expect(page.locator('[data-map] gmp-advanced-marker')).toHaveCount(2);

  await page.evaluate(() =>
    (window as unknown as FakeWindow).maps[1].emit('click', {
      domEvent: new Event('click'),
      latLng: { toJSON: () => ({ lat: 9, lng: 9 }) }
    })
  );
  await expect(log(page)).toHaveText('load, click 9');
});

test('loads the API only for a map near the viewport', async ({ page }) => {
  await page.goto('/googleMapsOptions');
  const created = () =>
    page.evaluate(() => (window as unknown as FakeWindow).maps.map(({ options, bounds }) => ({ options, bounds })));
  await expect.poll(async () => (await created()).length).toBe(1);
  expect((await created())[0].bounds).toEqual({ north: 36, south: 35, west: 139, east: 140, padding: 10 });
  await expect(page.getByRole('dialog')).toContainText('HeaderText');

  const warning = page.waitForEvent('console', (message) => message.text().includes('with other options'));
  await click(page, 'Second provider');
  await warning;
  await expect.poll(async () => (await created()).length).toBe(2);
  await expect(apiScript(page)).toHaveCount(1);

  await page.locator('#far').scrollIntoViewIfNeeded();
  await expect
    .poll(async () => (await created()).at(-1))
    .toEqual({ options: { center: { lat: 35, lng: 139 }, zoom: 5 } });
});

test('reports a script that fails and a key that Google does not accept', async ({ page }) => {
  await page.route(API, (route) => route.abort());
  await page.goto('/googleMaps');
  await expect(log(page)).toHaveText('error svelte-third-parties: Google Maps did not load');
  await expect(page.getByText('Loading')).toBeVisible();

  await page.unroute(API);
  await page.route(API, (route) => route.fulfill({ contentType: 'text/javascript', body: fakeApi }));
  await click(page, 'Toggle map');
  await click(page, 'Toggle map');
  await expect(page.locator('gmp-advanced-marker')).toHaveCount(2);

  await page.evaluate(() => (window as unknown as FakeWindow).gm_authFailure());
  await expect(log(page)).toHaveText(/, load, error svelte-third-parties: Google Maps did not accept the API key$/);
});

test('finds each map by its current name', async ({ page }) => {
  await page.goto('/googleMapsNames');
  const names = page.getByTestId('map-type');
  await expect(names).toHaveText(['hybrid', 'satellite', 'no map']);
  await click(page, 'Rename map');
  await expect(names).toHaveText(['hybrid', 'no map', 'satellite']);
  expect(await page.evaluate(() => (window as unknown as FakeWindow).maps.length)).toBe(2);
  await click(page, 'Remove map');
  await expect(names).toHaveText(['hybrid', 'no map', 'no map']);
});

test('a marker outside of the map waits for it, and forgets an option that is taken back', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/googleMapsNames');
  const marker = page.locator('[data-map] gmp-advanced-marker[title="Outside"]');
  await expect(marker.locator('gmp-pin')).toHaveCount(1);
  const anchor = () => marker.evaluate((element) => (element as unknown as { anchorLeft?: string }).anchorLeft ?? null);
  expect(await anchor()).toBe('0px');
  await click(page, 'Remove map');
  await expect.poll(anchor).toBeNull();
  expect(errors).toEqual([]);
});

test('reports a rejected key also after another handler that throws', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as FakeWindow).gm_authFailure = () => {
      throw new Error('from the page');
    };
  });
  await page.goto('/googleMapsNames');
  await expect(page.locator('[data-map]')).toHaveCount(2);
  await page.evaluate(() => {
    try {
      (window as unknown as FakeWindow).gm_authFailure();
    } catch {
      // Google ignores it too
    }
  });
  await expect(log(page)).toHaveText('svelte-third-parties: Google Maps did not accept the API key');
});

test('uses the API that the page has loaded in another way', async ({ page }) => {
  await page.addInitScript(`window.google = { maps: {} }; ${fakeApi}`);
  await page.goto('/googleMapsOptions');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(apiScript(page)).toHaveCount(0);
});
