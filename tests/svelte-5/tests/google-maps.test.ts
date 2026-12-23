import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

interface FakeMap {
  options: Record<string, unknown>;
  optionCalls: Record<string, unknown>[];
  bounds?: unknown;
  getCenter(): { toJSON(): { lat: number; lng: number } };
  getZoom(): number;
  getHeading(): number;
  /** Tells how the map is drawn, as the real one does some time after its creation. */
  start(renderingType: 'VECTOR' | 'RASTER'): void;
  moveCamera(camera: object): void;
  setZoom(zoom: number): void;
  addListener(type: string, handler: () => void): void;
  emit(type: string, event?: object): void;
}
interface FakeShape {
  name: string;
  map: FakeMap | null;
  options: Record<string, unknown>;
  writes: number;
  emit(type: string, event?: object): void;
  /** As the visitor does it. */
  drag(distance: number): void;
  setRadius(radius: number): void;
  getPath(): { setAt(index: number, point: object): void; getLength(): number };
}
type FakeWindow = Window & {
  maps: FakeMap[];
  shapes: FakeShape[];
  gm_authFailure: () => void;
  rejectKey: () => void;
};

/** Stands in for the Maps JavaScript API. As with the real one, `importLibrary` exists only when the callback runs. */
const fakeApi = `(() => {
  window.maps = [];
  window.shapes = [];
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
  const latLng = ({ lat, lng } = {}) => {
    const value = typeof lat === 'function' ? { lat: lat(), lng: lng() } : { lat, lng };
    return { lat: () => value.lat, lng: () => value.lng, toJSON: () => value };
  };
  class Controls {
    items = [];
    constructor(pane, position) {
      this.element = document.createElement('div');
      this.element.dataset.position = position;
      pane.append(this.element);
    }
    push(item) { this.items.push(item); this.element.append(item); }
    getArray() { return this.items; }
    removeAt(index) { this.items.splice(index, 1)[0].remove(); }
  }
  class MVCArray extends observable(Object) {
    constructor(items) { super(); this.items = items; }
    getArray() { return this.items; }
    getLength() { return this.items.length; }
    setAt(index, point) { this.items[index] = latLng(point); this.emit('set_at', index); }
  }
  const toPath = (points) => {
    if (!Array.isArray(points)) throw new Error('not an Array');
    return new MVCArray(points.map(latLng));
  };
  // The real ones ignore the pointer when they are not clickable, also for dragging
  class Shape extends observable(Object) {
    map = null;
    options = {};
    writes = 0;
    constructor() { super(); this.name = this.constructor.name; window.shapes.push(this); }
    setMap(map) { this.map = map; }
    setOptions(options) { Object.assign(this.options, options); }
    drag(distance) {
      if (!this.options.draggable || !this.options.clickable) return;
      this.emit('dragstart');
      this.move(({ lat, lng }) => ({ lat: lat + distance, lng }));
      this.emit('drag');
      this.emit('dragend');
    }
  }
  class Circle extends Shape {
    constructor({ center, radius }) { super(); this.center = latLng(center); this.radius = radius; }
    getCenter() { return this.center; }
    getRadius() { return this.radius; }
    // The real one emits it for the same value too
    setCenter(center) { this.writes++; this.center = latLng(center); this.emit('center_changed'); }
    setRadius(radius) { this.writes++; this.radius = radius; this.emit('radius_changed'); }
    move(change) { this.center = latLng(change(this.center.toJSON())); this.emit('center_changed'); }
  }
  class Rectangle extends Shape {
    constructor({ bounds }) { super(); this.bounds = bounds; }
    getBounds() {
      const { south, west, north, east } = this.bounds;
      return { toJSON: () => ({ south, west, north, east }) };
    }
    setBounds(bounds) { this.writes++; this.bounds = bounds; this.emit('bounds_changed'); }
    move(change) {
      const { south, west, north, east } = this.bounds;
      this.bounds = { south: change({ lat: south }).lat, west, north: change({ lat: north }).lat, east };
      this.emit('bounds_changed');
    }
  }
  class Polyline extends Shape {
    constructor({ path }) { super(); this.path = toPath(path); }
    getPath() { return this.path; }
    setPath(path) { this.writes++; this.path = toPath(path); }
    move(change) { this.path.items.forEach((point, index) => this.path.setAt(index, change(point.toJSON()))); }
  }
  class Polygon extends Polyline {
    constructor({ paths }) { super({ path: Array.isArray(paths[0]) ? paths[0] : paths }); }
    getPaths() { return new MVCArray([this.path]); }
    setPaths(paths) { this.setPath(Array.isArray(paths[0]) ? paths[0] : paths); }
  }
  class Map extends observable(Object) {
    optionCalls = [];
    constructor(div, options) {
      super();
      this.div = div;
      this.pane = document.createElement('div');
      this.pane.dataset.map = '';
      div.append(this.pane);
      this.options = options;
      this.controls = Array.from({ length: 26 }, (_, position) => new Controls(this.pane, position));
      this.camera = { center: latLng(options.center), zoom: options.zoom, heading: options.heading, tilt: options.tilt };
      window.maps.push(this);
      // The real one drops the heading and rounds the zoom
      if (options.renderingType === 'VECTOR') setTimeout(() => this.moveCamera({ heading: 0, zoom: options.zoom }));
    }
    start(renderingType) {
      this.renderingType = renderingType;
      this.emit('renderingtype_changed');
      // Not before the event, as with the real one
      this.fractional = renderingType === 'VECTOR';
    }
    getRenderingType() { return this.renderingType ?? 'UNINITIALIZED'; }
    getCenter() { return this.camera.center; }
    getZoom() { return this.camera.zoom; }
    getHeading() { return this.camera.heading; }
    getTilt() { return this.camera.tilt; }
    // The real one takes over any option as a property of the map
    getBounds() { return this.options.bounds ?? { toJSON: () => ({ north: 1, south: 0, east: 1, west: 0 }) }; }
    getProjection() { return {}; }
    getMapCapabilities() { return { isAdvancedMarkersAvailable: true }; }
    getMapTypeId() { return this.options.mapTypeId ?? 'roadmap'; }
    fitBounds(bounds, padding) { this.bounds = { ...(bounds.toJSON?.() ?? bounds), padding }; }
    setOptions(options) {
      if (Object.keys(options).length) this.optionCalls.push(options);
      Object.assign(this.options, options);
    }
    setZoom(zoom) { this.moveCamera({ zoom }); }
    moveCamera({ center, ...camera }) {
      if (camera.zoom && this.options.renderingType === 'VECTOR' && !this.fractional) camera.zoom = Math.round(camera.zoom);
      const before = this.camera;
      this.camera = { ...before, ...camera, ...(center && { center: latLng(center) }) };
      for (const name of ['heading', 'zoom']) if (before[name] !== this.camera[name]) this.emit(name + '_changed');
      setTimeout(() => { this.emit('bounds_changed'); this.emit('idle'); });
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
    constructor(options) {
      super();
      Object.assign(this, options);
      this.addEventListener('click', () => this.gmpClickable && this.dispatchEvent(new Event('gmp-click')));
    }
    // The clusterer uses it for gmp-click. Google documents only addEventListener for that event, but the real one
    // accepts this too, with a warning, and becomes clickable.
    addListener(type, handler) { this.gmpClickable = true; this.addEventListener(type, handler); }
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
  // Functions, because the clusterer copies the methods of the prototype with for…in
  function OverlayView() {}
  Object.assign(OverlayView.prototype, {
    getMap() { return this.overlayMap; },
    getProjection() { return {}; },
    setMap(map) {
      if (this.overlayMap) this.onRemove();
      this.overlayMap = map;
      if (map) this.onAdd();
    },
    addListener(type, handler) { (this[listeners] ??= []).push({ type, handler }); }
  });
  class LatLngBounds {
    points = [];
    constructor(...points) { points.forEach((point) => point && this.extend(point)); }
    extend(point) { this.points.push(latLng(point).toJSON()); }
    toJSON() {
      const lats = this.points.map(({ lat }) => lat), lngs = this.points.map(({ lng }) => lng);
      return { south: Math.min(...lats), west: Math.min(...lngs), north: Math.max(...lats), east: Math.max(...lngs) };
    }
  }
  // The real methods return nothing any more after Google has rejected the key
  window.rejectKey = () => {
    for (const { prototype } of [Map, Controls, MVCArray, InfoWindow, Circle, Rectangle, Polygon, Polyline]) {
      for (const target of [prototype, Object.getPrototypeOf(prototype)]) {
        if (target === Object.prototype) continue;
        for (const name of Object.getOwnPropertyNames(target)) if (name !== 'constructor') target[name] = () => {};
      }
    }
    window.gm_authFailure();
  };
  customElements.define('gmp-advanced-marker', AdvancedMarkerElement);
  customElements.define('gmp-pin', PinElement);
  setTimeout(() => {
    Object.assign(google.maps, {
      importLibrary: async (name) => {
        if (name === 'maps') return { Map, InfoWindow };
        return (google.maps.marker = { AdvancedMarkerElement, PinElement });
      },
      Map, Marker: { MAX_ZINDEX: 1000000 }, OverlayView, LatLngBounds, InfoWindow, Circle, Polygon, Polyline, Rectangle,
      LatLng: class { constructor(lat, lng) { return latLng(typeof lat === 'number' ? { lat, lng } : (lat ?? {})); } },
      Size: class { constructor(width, height) { Object.assign(this, { width, height }); } },
      event: {
        clearInstanceListeners: (target) => (target[listeners] = []),
        removeListener: (listener) => listener.remove(),
        trigger: (target, type, ...args) => {
          for (const entry of target[listeners] ?? []) if (entry.type === type) entry.handler(...args);
        }
      }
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

const view = (page: Page, index = 0) =>
  page.evaluate((index) => {
    const map = (window as unknown as FakeWindow).maps[index];
    return map && [map.getZoom(), map.getHeading()];
  }, index);
const start = (page: Page, renderingType: 'VECTOR' | 'RASTER', index = 0) =>
  page.evaluate(({ renderingType, index }) => (window as unknown as FakeWindow).maps[index].start(renderingType), {
    renderingType,
    index
  });

test('keeps the map when the page spreads the camera and writes it back', async ({ page }) => {
  await page.goto('/googleMapsVector');
  await expect(log(page)).toHaveText('16 0 45');
  await page.evaluate(() => (window as unknown as FakeWindow).maps[0].moveCamera({ zoom: 9 }));
  await expect(log(page)).toHaveText('9 0 45');
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => (window as unknown as FakeWindow).maps.map((map) => map.optionCalls))).toEqual([[]]);
});

test('gives a vector map the heading and the zoom that Google drops', async ({ page }) => {
  await page.goto('/googleMapsVector');
  await expect(log(page)).toHaveText('16 0 45');
  await start(page, 'VECTOR');
  await expect.poll(() => view(page)).toEqual([15.7, 90]);
  await expect(log(page)).toHaveText('15.7 90 45');

  await page.evaluate(() => (window as unknown as FakeWindow).maps[0].moveCamera({ zoom: 14.3, heading: 30 }));
  await expect(log(page)).toHaveText('14.3 30 45');
  await click(page, 'Dark');
  await expect.poll(() => view(page, 1)).toEqual([14, 0]);
  await start(page, 'VECTOR', 1);
  await expect.poll(() => view(page, 1)).toEqual([14.3, 30]);
});

test('leaves the camera of a new vector map where the visitor has moved it', async ({ page }) => {
  await page.goto('/googleMapsVector');
  await expect(log(page)).toHaveText('16 0 45');
  await page.evaluate(() => (window as unknown as FakeWindow).maps[0].moveCamera({ zoom: 12, heading: 10 }));
  await start(page, 'VECTOR');
  await page.waitForTimeout(100);
  expect(await view(page)).toEqual([12, 10]);

  // Also when that is where Google has put it
  await page.reload();
  await expect(log(page)).toHaveText('16 0 45');
  await page.evaluate(() => {
    const [map] = (window as unknown as FakeWindow).maps;
    map.moveCamera({ zoom: 12, heading: 10 });
    map.moveCamera({ zoom: 16, heading: 0 });
  });
  await start(page, 'VECTOR');
  await page.waitForTimeout(100);
  expect(await view(page)).toEqual([16, 0]);

  // Also when a handler of the page moves it while `Map` turns the map
  await page.reload();
  await expect(log(page)).toHaveText('16 0 45');
  await page.evaluate(() => {
    const [map] = (window as unknown as FakeWindow).maps;
    map.addListener('heading_changed', () => {
      // Google ignores `moveCamera` here
      map.setZoom(12);
      map.setZoom(16);
    });
  });
  await start(page, 'VECTOR');
  await expect.poll(async () => (await view(page))[1]).toBe(90);
  expect(await view(page)).toEqual([16, 90]);
});

test('does not bring back the zoom of a vector map that shows an area', async ({ page }) => {
  await page.goto('/googleMapsVector?bounds');
  // The zoom that Google finds for the area can be the rounded one of `defaultZoom`
  await expect.poll(async () => (await view(page))?.[0]).toBe(15);
  await start(page, 'VECTOR');
  await page.waitForTimeout(100);
  expect((await view(page))[0]).toBe(15);
});

test('does not turn a map that Google draws as an image', async ({ page }) => {
  await page.goto('/googleMapsVector');
  await expect(log(page)).toHaveText('16 0 45');
  await start(page, 'RASTER');
  await page.waitForTimeout(100);
  expect(await view(page)).toEqual([16, 0]);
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

  await page.evaluate(() => (window as unknown as FakeWindow).rejectKey());
  await expect(log(page)).toHaveText(/, load, error svelte-third-parties: Google Maps did not accept the API key$/);
  await expect(page.getByText('Loading')).toBeVisible();
  await expect(page.locator('gmp-advanced-marker')).toHaveCount(0);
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

/** Runs in the page with the shapes that are on a map. */
const onShapes = <Result>(page: Page, run: (shapes: Record<string, FakeShape>) => Result) =>
  page.evaluate(
    `(${run})(Object.fromEntries(window.shapes.filter(({ map }) => map).toReversed().map((shape) => [shape.name, shape])))`
  ) as Promise<Result>;

test('draws shapes that take part in clicks and dragging only when they need to', async ({ page }) => {
  await page.goto('/googleMapsShapes');
  await expect(page.getByTestId('polygon')).toHaveText('3');
  const shapes = () =>
    page.evaluate(() =>
      (window as unknown as FakeWindow).shapes.map(({ name, options, map }) => [name, !!map, { ...options }])
    );
  expect(await shapes()).toEqual([
    ['Circle', true, { clickable: true, draggable: true, editable: true }],
    ['Polygon', true, { clickable: true, draggable: true, editable: true, strokeColor: 'red' }],
    ['Polyline', true, { clickable: true, draggable: true, editable: true }],
    ['Polyline', true, { clickable: false, draggable: false, editable: false, strokeWeight: 2 }],
    ['Polyline', true, { clickable: false, draggable: false, editable: false }],
    ['Rectangle', true, { clickable: true, draggable: true, editable: false }]
  ]);
  // Nothing has changed yet
  await expect(log(page)).toHaveText('');
  expect(await onShapes(page, ({ Polyline }) => JSON.stringify(Polyline.getPath()))).toContain('"lat":38.5');

  await onShapes(page, ({ Polyline }) => Polyline.emit('mouseover', {}));
  await expect(log(page)).toHaveText('over');
  await click(page, 'Default color');
  await expect.poll(async () => (await shapes())[1][2]).not.toHaveProperty('strokeColor', 'red');
});

test('reports what the visitor does with a shape, and lets the page write it back', async ({ page }) => {
  await page.goto('/googleMapsShapes');
  await expect(page.getByTestId('polygon')).toHaveText('3');

  await onShapes(page, ({ Polygon }) => Polygon.drag(5));
  // Once for all points, and before the end of dragging
  await expect(log(page)).toHaveText('paths 5/5/15, dragend 5/5/15');
  await click(page, 'Clear');
  await onShapes(page, ({ Polygon }) => Polygon.getPath().setAt(0, { lat: 7, lng: 0 }));
  await expect(log(page)).toHaveText('paths 7/5/15');
  await click(page, 'Clear');

  await onShapes(page, ({ Circle, Rectangle }) => {
    Circle.drag(3);
    Rectangle.drag(3);
  });
  await expect(log(page)).toHaveText('center 4, bounds 5');
  expect(
    await onShapes(page, ({ Circle, Polygon, Rectangle }) => [Circle.writes, Polygon.writes, Rectangle.writes])
  ).toEqual([0, 0, 0]);
});

test('follows the geometry of the props, and still reports what the visitor does after that', async ({ page }) => {
  await page.goto('/googleMapsShapes');
  await expect(page.getByTestId('polygon')).toHaveText('3');
  await click(page, 'Grow');
  await expect(log(page)).toHaveText('radius 300');
  await click(page, 'Clear');

  await click(page, 'Add a point');
  await expect.poll(() => onShapes(page, ({ Polygon }) => Polygon.writes)).toBe(1);
  await onShapes(page, ({ Polygon }) => Polygon.getPath().setAt(3, { lat: 30, lng: 30 }));
  await expect(log(page)).toHaveText('paths 0/0/10/30');
  expect(await onShapes(page, ({ Polygon }) => Polygon.writes)).toBe(1);

  await click(page, 'Empty line');
  await expect.poll(() => onShapes(page, ({ Polyline }) => Polyline.getPath().getLength())).toBe(0);
});

test('removes shapes, and keeps them when the map is created again', async ({ page }) => {
  await page.goto('/googleMapsShapes');
  await expect(page.getByTestId('polygon')).toHaveText('3');
  const onMap = (index: number) =>
    page.evaluate((index) => {
      const { maps, shapes } = window as unknown as FakeWindow;
      return shapes.filter(({ map }) => map === maps[index]).length;
    }, index);
  await click(page, 'Dark');
  await expect.poll(() => onMap(1)).toBe(6);
  expect(await page.evaluate(() => (window as unknown as FakeWindow).shapes.length)).toBe(6);
  await expect(page.locator('[data-map] .control')).toHaveCount(1);

  await click(page, 'Toggle shapes');
  await expect(page.getByTestId('polygon')).toHaveText('none');
  expect(await page.evaluate(() => (window as unknown as FakeWindow).shapes.some(({ map }) => map))).toBe(false);
  await expect(page.locator('.control')).toHaveCount(0);
  await click(page, 'Toggle shapes');
  await expect.poll(() => onMap(1)).toBe(6);
});

test('the page goes on working when Google rejects the key', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/googleMapsShapes');
  await expect(page.getByTestId('polygon')).toHaveText('3');
  await page.evaluate(() => (window as unknown as FakeWindow).rejectKey());
  await expect(page.getByTestId('polygon')).toHaveText('none');
  await expect(page.locator('[data-map]')).toHaveCount(0);
  for (const name of ['Add a point', 'Dark', 'Toggle shapes', 'Toggle shapes']) await click(page, name);
  await click(page, 'Second map');
  await expect(log(page)).toHaveText('error svelte-third-parties: Google Maps did not accept the API key');
  await expect(page.locator('[data-map]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('does not try a rejected key again, also when the API then fails to load', async ({ page }) => {
  let requests = 0;
  let fail = () => {};
  await page.route(API, async (route) => {
    if (requests++) return route.fulfill({ contentType: 'text/javascript', body: fakeApi });
    await new Promise<void>((resolve) => (fail = resolve));
    await route.abort();
  });
  await page.goto('/googleMapsShapes', { waitUntil: 'commit' });
  await expect.poll(() => requests).toBe(1);
  await page.evaluate(() => (window as unknown as FakeWindow).gm_authFailure());
  const failed = page.waitForEvent('requestfailed');
  fail();
  await failed;
  await click(page, 'Second map');
  await expect(log(page)).toHaveText('error svelte-third-parties: Google Maps did not accept the API key');
  await expect(page.locator('[data-map]')).toHaveCount(0);
  expect(requests).toBe(1);
});

test('puts a control of the page on the map', async ({ page }) => {
  await page.goto('/googleMapsShapes');
  await expect(page.locator('[data-position="1"] .control')).toHaveCount(1);
  await click(page, 'Control 0');
  await click(page, 'Move control');
  await expect(page.locator('[data-position="11"] .control')).toHaveText('Control 1');
  await expect(page.locator('.control')).toHaveCount(1);
});

test('uses the API that the page has loaded in another way', async ({ page }) => {
  await page.addInitScript(`window.google = { maps: {} }; ${fakeApi}`);
  await page.goto('/googleMapsOptions');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(apiScript(page)).toHaveCount(0);
});

const titles = (page: Page) =>
  page
    .locator('gmp-advanced-marker')
    .evaluateAll((markers) => markers.map((marker) => (marker as HTMLElement).title || 'own').sort());

test('puts markers that are close to each other into a cluster', async ({ page }) => {
  await page.goto('/googleMapsClusters');
  await expect.poll(() => titles(page)).toEqual(['Cluster of 3 markers', 'far']);

  await click(page, 'Remove the last');
  await expect.poll(() => titles(page)).toEqual(['Cluster of 3 markers']);
  await click(page, 'Add one');
  await expect.poll(() => titles(page)).toEqual(['Cluster of 4 markers']);
  await click(page, 'Move the first');
  await expect.poll(() => titles(page)).toEqual(['Cluster of 3 markers', 'a']);
  await click(page, 'Move all');
  await expect.poll(() => titles(page)).toEqual(['Cluster of 4 markers']);

  await click(page, 'Dark');
  await expect.poll(() => page.evaluate(() => (window as unknown as FakeWindow).maps.length)).toBe(2);
  await expect.poll(() => titles(page)).toEqual(['Cluster of 4 markers']);

  await click(page, 'Toggle clusterer');
  await expect.poll(() => titles(page)).toEqual([]);
  await click(page, 'Toggle clusterer');
  await expect.poll(() => titles(page)).toEqual(['Cluster of 4 markers']);
  await click(page, 'Fewer clusters');
  await expect.poll(() => titles(page)).toEqual(['a', 'b', 'c', 'd']);
});

/** Dispatches the event of a drag, then presses a button of the page. Returns whether that took the marker off the map. */
const dragFar = (page: Page, type: string, { lat, press }: { lat?: number; press?: string } = {}) =>
  page.getByTitle('far').evaluate(
    async (marker, { type, lat, press }) => {
      let removed = false;
      const observer = new MutationObserver(() => (removed = true));
      observer.observe(marker.parentElement!, { childList: true });
      if (lat) Object.assign(marker, { position: { lat, lng: 139.763 } });
      marker.dispatchEvent(new Event(type));
      [...document.querySelectorAll('button')].find(({ textContent }) => textContent === press)?.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
      observer.disconnect();
      return removed;
    },
    { type, lat, press }
  );

test('leaves a marker in place while the visitor drags it', async ({ page }) => {
  await page.goto('/googleMapsClusters');
  await expect.poll(() => titles(page)).toEqual(['Cluster of 3 markers', 'far']);
  expect(await dragFar(page, 'gmp-dragstart')).toBe(false);
  expect(await dragFar(page, 'gmp-drag', { lat: 35.684 })).toBe(false);
  expect(await dragFar(page, 'gmp-drag', { lat: 35.683 })).toBe(false);
  expect(await dragFar(page, 'gmp-dragend')).toBe(true);
  await expect.poll(() => titles(page)).toEqual(['Cluster of 4 markers']);
});

test('takes new options after the visitor has dropped the marker', async ({ page }) => {
  await page.goto('/googleMapsClusters');
  await expect.poll(() => titles(page)).toEqual(['Cluster of 3 markers', 'far']);
  expect(await dragFar(page, 'gmp-dragstart', { press: 'Fewer clusters' })).toBe(false);
  expect(await dragFar(page, 'gmp-dragend')).toBe(true);
  await expect.poll(() => titles(page)).toEqual(['a', 'b', 'c', 'far']);
});

test('goes on when the page removes the marker that the visitor drags', async ({ page }) => {
  await page.goto('/googleMapsClusters');
  await expect.poll(() => titles(page)).toEqual(['Cluster of 3 markers', 'far']);
  expect(await dragFar(page, 'gmp-dragstart', { press: 'Remove the last' })).toBe(true);
  await expect.poll(() => titles(page)).toEqual(['Cluster of 3 markers']);
  await click(page, 'Own clusters');
  await expect.poll(() => titles(page)).toEqual(['own']);
});

test('a click on a cluster zooms in, or does what the page wants', async ({ page }) => {
  await page.goto('/googleMapsClusters');
  await page.getByTitle('Cluster of 3 markers').click();
  const bounds = () => page.evaluate(() => (window as unknown as FakeWindow).maps[0].bounds);
  await expect.poll(bounds).toMatchObject({ south: 35.68, west: 139.76, north: 35.682, east: 139.762 });

  await click(page, 'Own click');
  await page.getByTitle('Cluster of 3 markers').click();
  await expect(log(page)).toHaveText('cluster');
});

test('shows content of the page in a cluster', async ({ page }) => {
  await page.goto('/googleMapsClusters');
  await click(page, 'Own clusters');
  await expect.poll(() => titles(page)).toEqual(['far', 'own']);
  await click(page, '3 places, 0 clicks');
  await click(page, 'Add one');
  await expect.poll(() => titles(page)).toEqual(['far', 'own']);
  await expect(page.getByText('4 places, 1 clicks')).toHaveCount(1);
  await expect(page.getByText('places,')).toHaveCount(1);
  await click(page, 'Toggle clusterer');
  await expect(page.getByText('places,')).toHaveCount(0);
});

test('a clusterer goes away quietly when Google rejects the key', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/googleMapsClusters');
  await expect.poll(() => titles(page)).toHaveLength(2);
  await page.evaluate(() => (window as unknown as FakeWindow).rejectKey());
  await expect(page.locator('gmp-advanced-marker')).toHaveCount(0);
  await click(page, 'Add one');
  await click(page, 'Toggle clusterer');
  await click(page, 'Toggle clusterer');
  await expect(log(page)).toBeAttached();
  expect(errors).toEqual([]);
});

test('renders a static map on the server, without inline handlers', async ({ page, request }) => {
  const html = await (await request.get('/googleMapsClusters')).text();
  expect(html).toContain('https://maps.googleapis.com/maps/api/staticmap?key=KEY');
  expect(html).not.toContain('onload=');

  await page.goto('/googleMapsClusters');
  const map = page.getByRole('img', { name: 'Tokyo' });
  await expect(map).toHaveAttribute('loading', 'lazy');
  await expect(map).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  await expect(map).toHaveAttribute('width', '100%');
  await expect(map).toHaveAttribute('height', '200');
  await expect(map).toHaveClass('static');
});
