import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

type FakeWindow = Window & {
  requests: { input: string; sessionToken: { id: number }; includedRegionCodes?: string[] }[];
  /** How long the next answers take, in milliseconds. */
  delays: Record<string, number>;
  refused: boolean;
  libraries: string[];
  details: { fields: string[]; id: string }[];
};

/**
 * Stands in for the Places library. As with the real one, the field has no height and takes no focus until some time
 * after it is on the page, and the button that empties it causes no `input` event.
 */
const fakeApi = `(() => {
  Object.assign(window, { requests: [], delays: {}, libraries: [], details: [], refused: false });
  const wait = (name) => new Promise((resolve) => setTimeout(resolve, window.delays[name] ?? 0));
  const refuse = () => { if (window.refused) throw new Error('refused'); };
  const createPrediction = (id, text) => ({
    placeId: id,
    text: { text },
    toPlace: () => ({
      id,
      async fetchFields({ fields }) {
        window.details.push({ fields, id });
        await wait(id);
        refuse();
        for (const field of fields) this[field] = field + ' of ' + id;
      }
    })
  });
  const find = (input) => ['Station', 'Castle'].map((kind) => createPrediction(input + '-' + kind, input + ' ' + kind));

  class PlaceAutocompleteElement extends HTMLElement {
    static formAssociated = true;
    #internals = this.attachInternals();
    #root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    #input = document.createElement('input');
    #list = document.createElement('div');
    #options = {};
    constructor(options) { super(); Object.assign(this, options); }
    connectedCallback() {
      this.style.setProperty('box-sizing', 'border-box');
      requestAnimationFrame(() => {
        this.#root.innerHTML = '<style>:host { display: block; border: 1px solid } input { height: 48px; box-sizing: border-box }</style>';
        const clear = document.createElement('button');
        clear.textContent = 'Clear';
        clear.type = 'button';
        clear.onclick = () => (this.value = '');
        this.#root.append(this.#input, clear, this.#list);
        this.#input.setAttribute('aria-label', this.labels?.[0]?.textContent ?? this.getAttribute('aria-label') ?? 'Search');
        this.#input.oninput = () => { this.value = this.#input.value; this.#search(); };
      });
    }
    #search() {
      if (window.refused) return this.dispatchEvent(new Event('gmp-error'));
      this.#list.replaceChildren(...find(this.value).map((prediction) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.textContent = prediction.text.text;
        item.onclick = () => {
          this.value = prediction.text.text;
          this.#list.replaceChildren();
          this.dispatchEvent(Object.assign(new Event('gmp-select', { bubbles: true }), { placePrediction: prediction }));
        };
        return item;
      }));
    }
    get value() { return this.#input.value; }
    set value(value) { this.#input.value = value ?? ''; this.#internals.setFormValue(this.#input.value); }
    get name() { return this.getAttribute('name'); }
    set name(name) { if (name) this.setAttribute('name', name); else this.removeAttribute('name'); }
    get labels() { return this.#internals.labels; }
    get options() { return this.#options; }
  }
  for (const name of ['placeholder', 'includedRegionCodes', 'includedPrimaryTypes', 'noInputIcon', 'locationBias']) {
    Object.defineProperty(PlaceAutocompleteElement.prototype, name, {
      set(value) { this.options[name] = value; },
      get() { return this.options[name]; }
    });
  }
  let tokens = 0;
  const places = {
    PlaceAutocompleteElement,
    AutocompleteSessionToken: class { id = ++tokens; },
    AutocompleteSuggestion: {
      async fetchAutocompleteSuggestions(request) {
        if (!request.input) throw new Error('empty string is not an accepted value');
        window.requests.push(request);
        await wait(request.input);
        refuse();
        return { suggestions: find(request.input).map((placePrediction) => ({ placePrediction })) };
      }
    }
  };
  setTimeout(() => {
    google.maps.importLibrary = async (name) => {
      window.libraries.push(name);
      if (name !== 'places') return {};
      if (!customElements.get('gmp-place-autocomplete')) {
        customElements.define('gmp-place-autocomplete', PlaceAutocompleteElement);
      }
      return places;
    };
    google.maps.__ib__?.();
  });
})();`;

const API = 'https://maps.googleapis.com/maps/api/js?**';

/** Holds the script back until the function that it returns is called. */
async function holdApi(page: Page) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(API, async (route) => {
    await held;
    await route.fulfill({ contentType: 'text/javascript', body: fakeApi });
  });
  return release;
}

test.beforeEach(({ page }) =>
  page.route(API, (route) => route.fulfill({ contentType: 'text/javascript', body: fakeApi }))
);

const log = (page: Page) => page.locator('output');
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const field = (page: Page) => page.locator('gmp-place-autocomplete#address');
const plain = (page: Page) => page.locator('input#address');
const read = <T>(page: Page, get: (page: FakeWindow) => T) =>
  page.evaluate(`(${get.toString()})(window)`) as Promise<T>;
const change = (page: Page, set: (page: FakeWindow) => void) => read(page, set);

test.describe('PlaceAutocomplete', () => {
  test('is a plain field in the HTML of the server', async ({ request }) => {
    const html = await (await request.get('/googlePlaces')).text();
    const input = html.match(/<input[^>]*>/)?.[0];
    expect(input).toContain('id="address"');
    expect(input).toContain('name="address"');
    expect(input).toContain('placeholder="Street"');
    expect(input).toContain('data-kind="home"');
    expect(input).not.toMatch(/region|icon|fields/i);
    expect(html).not.toContain('gmp-place-autocomplete');
  });

  test('sends what the visitor types when Google is blocked', async ({ page }) => {
    await page.route(API, (route) => route.abort());
    await page.goto('/googlePlaces');
    await expect(log(page)).toHaveText('error Google Maps did not load');
    await page.getByLabel('Address').fill('Main Street 1');
    await expect(page.getByTestId('address')).toHaveText('Main Street 1');
    await click(page, 'Send');
    await expect(log(page)).toHaveText(/, sent address=Main\+Street\+1$/);
    await click(page, 'Reset');
    await expect(page.getByTestId('address')).toHaveText('');
    await click(page, 'Kyoto');
    await expect(plain(page)).toHaveValue('Kyoto');
  });

  test('gives way to the field of Google, which gets the attributes and the options', async ({ page }) => {
    await page.goto('/googlePlaces');
    await expect(field(page)).toBeVisible();
    await expect(page.locator('form input')).toHaveCount(1); // in the shadow root of the field
    await expect(page.locator('#address')).toHaveCount(1);
    await expect(log(page)).toHaveText('load');
    expect(await read(page, (page) => page.libraries)).toEqual(['places']);

    await expect(field(page)).toHaveAttribute('data-kind', 'home');
    await expect(field(page)).toHaveClass(/wide/);
    await expect(field(page)).toHaveCSS('max-width', '400px');
    await expect(field(page)).not.toHaveAttribute('inert');
    const options = () => field(page).evaluate((element) => (element as unknown as { options: object }).options);
    expect(await options()).toMatchObject({ placeholder: 'Street', includedRegionCodes: ['jp'], noInputIcon: true });
    await click(page, 'United States');
    expect(await options()).toMatchObject({ includedRegionCodes: ['us'] });

    await field(page).getByRole('textbox').fill('Osaka');
    await expect(page.getByTestId('address')).toHaveText('Osaka');
    await click(page, 'Send');
    await expect(log(page)).toHaveText(/sent address=Osaka$/);
  });

  test('does not take the field away while the visitor types in it', async ({ page }) => {
    const release = await holdApi(page);
    // Without the script the page never gets to `load`
    await page.goto('/googlePlaces', { waitUntil: 'commit' });
    await plain(page).pressSequentially('Osa');
    release();
    await expect(log(page)).toHaveText(/load/);
    await page.waitForTimeout(300);
    await expect(plain(page)).toBeFocused();
    await plain(page).pressSequentially('ka');
    await expect(plain(page)).toHaveValue('Osaka');
    await plain(page).blur();
    await expect(field(page)).toHaveJSProperty('value', 'Osaka');
    await expect(plain(page)).toHaveCount(0);
  });

  test('gives way when the visitor empties the field, without bringing the text back', async ({ page }) => {
    const release = await holdApi(page);
    await page.goto('/googlePlaces', { waitUntil: 'commit' });
    await plain(page).pressSequentially('O');
    release();
    await expect(log(page)).toHaveText(/load/);
    await page.waitForTimeout(300);
    await page.keyboard.press('Backspace');
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveJSProperty('value', '');
    await expect(page.getByTestId('address')).toHaveText('');
    await expect(log(page)).toHaveText('input, load, input');
  });

  test('moves the focus over when the visitor has not typed yet', async ({ page }) => {
    const release = await holdApi(page);
    // Without the script the page never gets to `load`
    await page.goto('/googlePlaces', { waitUntil: 'commit' });
    await plain(page).focus();
    release();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type('Osaka');
    await expect(field(page)).toHaveJSProperty('value', 'Osaka');
  });

  test('gives the page the place with the fields that it wants', async ({ page }) => {
    await page.goto('/googlePlaces');
    await field(page).getByRole('textbox').fill('Osaka');
    await click(page, 'Osaka Castle');
    await expect(log(page)).toHaveText('load, input, place formattedAddress of Osaka-Castle');
    await expect(page.getByTestId('address')).toHaveText('Osaka Castle');
    expect(await read(page, (page) => page.details)).toEqual([{ fields: ['formattedAddress'], id: 'Osaka-Castle' }]);
  });

  test('forgets a place when the visitor goes on before its details arrive', async ({ page }) => {
    await page.goto('/googlePlaces');
    await expect(field(page)).toBeVisible();
    await change(page, (page) => (page.delays = { 'Osaka-Castle': 400 }));
    const input = field(page).getByRole('textbox');
    await input.fill('Osaka');
    await click(page, 'Osaka Castle');
    await input.fill('Kobe');
    await click(page, 'Kobe Station');
    await page.waitForTimeout(600);
    await expect(log(page)).toHaveText('load, input, input, place formattedAddress of Kobe-Station');
  });

  test('forgets a place when the page or a reset changes the text before its details arrive', async ({ page }) => {
    await page.goto('/googlePlaces');
    await change(page, (page) => (page.delays = { 'Osaka-Castle': 400 }));
    for (const name of ['Reset', 'Kyoto']) {
      await field(page).getByRole('textbox').fill('Osaka');
      await click(page, 'Osaka Castle');
      await click(page, name);
      await page.waitForTimeout(600);
    }
    expect(await read(page, (page) => page.details)).toHaveLength(2);
    await expect(log(page)).toHaveText('load, input, input');
  });

  test('gives the place to a page that shortens the text at once', async ({ page }) => {
    await page.goto('/googlePlaces?short');
    await field(page).getByRole('textbox').fill('Osaka');
    await click(page, 'Osaka Castle');
    await expect(log(page)).toHaveText('load, input, place formattedAddress of Osaka-Castle');
    await expect(field(page)).toHaveJSProperty('value', 'Osaka');
  });

  test('gives no place to a page that removes the field at once', async ({ page }) => {
    await page.goto('/googlePlaces?once');
    await field(page).getByRole('textbox').fill('Osaka');
    await click(page, 'Osaka Castle');
    await expect(field(page)).toHaveCount(0);
    await page.waitForTimeout(200);
    await expect(log(page)).toHaveText('load, input');
  });

  test('follows the value of the page, the button that empties it, and the reset of the form', async ({ page }) => {
    await page.goto('/googlePlaces');
    await expect(field(page)).toBeVisible();
    await click(page, 'Kyoto');
    await expect(field(page)).toHaveJSProperty('value', 'Kyoto');
    await click(page, 'Clear');
    await expect(page.getByTestId('address')).toHaveText('');
    await expect(log(page)).toHaveText('load, input');
    await click(page, 'Kyoto');
    await click(page, 'Reset');
    await expect(page.getByTestId('address')).toHaveText('');
    await expect(field(page)).toHaveJSProperty('value', '');
  });

  test('loads the API only for a field near the viewport', async ({ page }) => {
    await page.goto('/googlePlaces?lazy');
    await page.waitForTimeout(300);
    await expect(page.locator('script[src^="https://maps.googleapis.com/"]')).toHaveCount(0);
    await plain(page).scrollIntoViewIfNeeded();
    await expect(field(page)).toBeVisible();
  });

  test('reports once that Google refuses to answer', async ({ page }) => {
    await page.goto('/googlePlaces');
    await expect(field(page)).toBeVisible();
    await change(page, (page) => (page.refused = true));
    await field(page).getByRole('textbox').pressSequentially('Osa');
    await expect(log(page)).toHaveText('load, error Google refused to look for places, input, input, input');
    await expect(page.getByTestId('address')).toHaveText('Osa');
  });

  test('reports details that fail', async ({ page }) => {
    await page.goto('/googlePlaces');
    await field(page).getByRole('textbox').fill('Osaka');
    await change(page, (page) => (page.refused = true));
    await click(page, 'Osaka Castle');
    await expect(log(page)).toHaveText('load, input, error refused');
    await expect(page.getByTestId('address')).toHaveText('Osaka Castle');
  });

  test('goes away and comes back with the text of the page', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.goto('/googlePlaces');
    await field(page).getByRole('textbox').fill('Osaka');
    await click(page, 'Toggle');
    await expect(page.locator('#address')).toHaveCount(0);
    await click(page, 'Toggle');
    await expect(field(page)).toHaveJSProperty('value', 'Osaka');
    await page.getByRole('link', { name: 'Top' }).click();
    await expect(page.getByRole('heading', { name: 'Top' })).toBeVisible();
    await page.goBack();
    await expect(field(page)).toHaveJSProperty('value', '');
    expect(errors).toEqual([]);
  });
});

test.describe('useAutocompleteSuggestions', () => {
  const search = (page: Page) => page.getByLabel('Search');
  const items = (page: Page) => page.getByRole('listitem');
  const inputs = (page: Page) => read(page, (page) => page.requests.map(({ input }) => input));
  const tokens = (page: Page) => read(page, (page) => page.requests.map(({ sessionToken }) => sessionToken.id));

  test.beforeEach(async ({ page }) => {
    await page.goto('/googlePlacesData');
    await expect(page.getByTestId('library')).toHaveText('library');
  });

  test('asks when the visitor pauses, and never for an empty text', async ({ page }) => {
    await search(page).pressSequentially('Osaka', { delay: 20 });
    await expect(items(page)).toHaveText(['Osaka Station', 'Osaka Castle']);
    expect(await inputs(page)).toEqual(['Osaka']);
    expect(await read(page, (page) => page.requests[0].includedRegionCodes)).toEqual(['jp']);
    await click(page, 'United States');
    await expect.poll(() => read(page, (page) => page.requests.at(-1)?.includedRegionCodes)).toEqual(['us']);
    expect(await tokens(page)).toEqual([1, 1]);

    await search(page).fill('  ');
    await expect(items(page)).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await inputs(page)).toEqual(['Osaka', 'Osaka']);
    await expect(page.getByTestId('state')).toHaveText('idle');
  });

  test('ignores an answer that comes too late', async ({ page }) => {
    await change(page, (page) => (page.delays = { Osaka: 700, Nara: 700 }));
    await search(page).fill('Osaka');
    await expect(page.getByTestId('state')).toHaveText('loading');
    await search(page).fill('Kobe');
    await expect(items(page)).toHaveText(['Kobe Station', 'Kobe Castle']);
    await page.waitForTimeout(700);
    await expect(items(page)).toHaveText(['Kobe Station', 'Kobe Castle']);

    await search(page).fill('Nara');
    await expect(page.getByTestId('state')).toHaveText('loading');
    await search(page).fill('');
    await expect(page.getByTestId('state')).toHaveText('idle');
    await page.waitForTimeout(800);
    await expect(items(page)).toHaveCount(0);
  });

  test('a choice ends the session and is not looked up again', async ({ page }) => {
    await search(page).fill('Osaka');
    await click(page, 'Osaka Castle');
    await expect(page.getByTestId('chosen')).toHaveText('formattedAddress of Osaka-Castle');
    expect(await read(page, (page) => page.details)).toEqual([{ fields: ['formattedAddress'], id: 'Osaka-Castle' }]);
    await expect(items(page)).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await inputs(page)).toEqual(['Osaka']);

    await search(page).fill('Kobe');
    await expect(items(page)).toHaveCount(2);
    await click(page, 'New session');
    await expect(items(page)).toHaveCount(0);
    await search(page).fill('Nara');
    await expect(items(page)).toHaveCount(2);
    expect(await tokens(page)).toEqual([1, 2, 3]);
  });

  test('asks nothing when the options change before the details of a choice arrive', async ({ page }) => {
    await change(page, (page) => (page.delays = { 'Osaka-Castle': 500 }));
    await search(page).fill('Osaka');
    await click(page, 'Osaka Castle');
    await click(page, 'United States');
    await expect(page.getByTestId('chosen')).toHaveText('formattedAddress of Osaka-Castle');
    await page.waitForTimeout(300);
    expect(await inputs(page)).toEqual(['Osaka']);
    await expect(items(page)).toHaveCount(0);
  });

  test('looks up a chosen text again in a new search', async ({ page }) => {
    await search(page).fill('Osaka');
    await click(page, 'Osaka Castle');
    await expect(page.getByTestId('chosen')).toHaveText('formattedAddress of Osaka-Castle');
    await search(page).fill('');
    await search(page).fill('Osaka Castle');
    await expect(items(page)).toHaveCount(2);

    await click(page, 'Osaka Castle Castle');
    await expect(page.getByTestId('chosen')).toHaveText('formattedAddress of Osaka Castle-Castle');
    await click(page, 'New session');
    await search(page).fill('Osaka Castle Castle');
    await expect(items(page)).toHaveCount(2);
    expect(await tokens(page)).toEqual([1, 2, 3]);
  });

  test('asks nothing when the session ends before the visitor pauses', async ({ page }) => {
    await search(page).fill('Osaka');
    await click(page, 'New session');
    await page.waitForTimeout(400);
    expect(await inputs(page)).toEqual([]);
    await expect(items(page)).toHaveCount(0);
  });

  test('reports a failure once, and forgets it when Google answers again', async ({ page }) => {
    await change(page, (page) => (page.refused = true));
    await search(page).fill('Osaka');
    await expect(page.getByTestId('state')).toHaveText('idle refused');
    await search(page).fill('Osaka C');
    await expect.poll(() => inputs(page)).toHaveLength(2);
    await expect(log(page)).toHaveText('refused');

    await change(page, (page) => (page.refused = false));
    await search(page).fill('Kobe');
    await expect(items(page)).toHaveCount(2);
    await expect(page.getByTestId('state')).toHaveText('idle');
    await change(page, (page) => (page.refused = true));
    await click(page, 'Kobe Castle');
    await expect(page.getByTestId('chosen')).toHaveText('failed refused');
  });

  test('stops when its component is gone', async ({ page }) => {
    await search(page).fill('Osaka');
    await click(page, 'Remove');
    await page.waitForTimeout(400);
    expect(await inputs(page)).toEqual([]);
  });
});
