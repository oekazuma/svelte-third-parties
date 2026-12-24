import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const EMBED = 'https://app.cal.com/embed/embed.js';

/** Behaves as the real one was measured to do with a public booking page. */
const embed = `(() => {
  customElements.define('cal-inline', class extends HTMLElement {});
  const cal = window.Cal;
  const calls = (window.calls = []);
  const fire = (window.fire = (ns, type, data = {}) => {
    for (const name of [type, '*']) {
      window.dispatchEvent(new CustomEvent('CAL:' + ns + ':' + name, { detail: { type, namespace: ns, data } }));
    }
  });
  class Embed {
    constructor(ns, queue) {
      this.ns = ns;
      this.origin = 'https://app.cal.com';
      // What the page sends before the iframe is ready stays here, for each later iframe too
      this.kept = [];
      const run = ([name, ...args]) => {
        calls.push([ns, name]);
        this[name](...args);
      };
      queue.forEach(run);
      queue.splice(0);
      queue.push = run;
    }
    init(first, second) {
      const config = typeof first === 'string' ? second : first;
      this.origin = config?.origin ?? this.origin;
    }
    initNamespace(ns) {
      cal.ns[ns].instance ??= new Embed(ns, cal.ns[ns].q);
    }
    inline({ elementOrSelector: container, calLink, config = {} }) {
      if (this.element?.isConnected) return console.warn('Inline embed already exists. Ignoring this call');
      // The real one writes into the object that it gets
      config.embedType = 'inline';
      this.element = document.createElement('cal-inline');
      this.iframe = document.createElement('iframe');
      this.iframe.src = this.origin + '/' + calLink + '/embed?' + new URLSearchParams({ ...config, embed: this.ns });
      this.iframe.dataset.ui = '[]';
      this.ready = false;
      this.element.append(this.iframe);
      container.append(this.element);
      setTimeout(() => {
        this.ready = true;
        this.kept.forEach((options) => this.ui(options));
        fire(this.ns, '__iframeReady');
        fire(this.ns, 'linkReady');
      }, 20);
    }
    modal({ calLink }) {
      const box = document.createElement('cal-modal-box');
      box.textContent = calLink;
      document.body.append(box);
    }
    ui(options) {
      if (!this.ready) return this.kept.push(options);
      this.iframe.dataset.ui = JSON.stringify([...JSON.parse(this.iframe.dataset.ui), options.theme]);
    }
    on({ action, callback }) {
      window.addEventListener('CAL:' + this.ns + ':' + action, callback);
    }
    off({ action, callback }) {
      window.removeEventListener('CAL:' + this.ns + ':' + action, callback);
    }
  }
  cal.instance = new Embed('', cal.q);
})();`;

test.beforeEach(async ({ page }) => {
  await page.route(EMBED, (route) => route.fulfill({ contentType: 'text/javascript', body: embed }));
  await page.route(/cal\.(example\.)?com\/ada\//, (route) => route.fulfill({ contentType: 'text/html', body: '' }));
});

const scripts = (page: Page) => page.locator(`script[src="${EMBED}"]`);
const log = async (page: Page) => ((await page.locator('output').textContent()) ?? '').split(', ').filter(Boolean);
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const frames = (page: Page, id: string) => page.locator(`#${id} iframe`);
const sources = (page: Page, id: string) =>
  frames(page, id).evaluateAll((all) =>
    all.map((frame) => {
      const { origin, pathname, searchParams } = new URL((frame as HTMLIFrameElement).src);
      return [origin + pathname, Object.fromEntries(searchParams)];
    })
  );
const show = async (page: Page) => {
  await page.locator('#second').scrollIntoViewIfNeeded();
  await expect(frames(page, 'first')).toHaveCount(1);
  await expect(frames(page, 'second')).toHaveCount(1);
};

test('keeps room for the booking page and loads it near the viewport', async ({ page }) => {
  await page.goto('/cal');
  await expect(page.locator('#first')).toHaveClass(/(^| )mine( |$)/);
  await expect(page.locator('#first')).toHaveCSS('min-height', '570px');
  await expect(scripts(page)).toHaveCount(0);

  await show(page);
  await expect(scripts(page)).toHaveCount(1);
  expect(await scripts(page).evaluate((script: HTMLScriptElement) => script.nonce)).toBe('abc');
});

test('shows several booking pages, also without a namespace', async ({ page }) => {
  await page.goto('/cal');
  await show(page);
  // The first that comes near the viewport gets the default namespace
  const [[[first, { embed: one, ...config }]], [[second, { embed: two }]]] = (await Promise.all(
    ['first', 'second'].map((id) => sources(page, id))
  )) as [string, Record<string, string>][][];
  expect(first).toBe('https://cal.example.com/ada/first/embed');
  expect(config).toEqual({ name: 'Ada', theme: 'light', embedType: 'inline' });
  expect(second).toBe('https://app.cal.com/ada/second/embed');
  expect([one, two].toSorted()).toEqual(['', '-1']);
  await expect.poll(async () => (await log(page)).toSorted()).toEqual(['first linkReady', 'second linkReady']);
});

test('uses the same few namespaces again', async ({ page }) => {
  await page.goto('/cal');
  // Without scrolling, so that the second component is the first to load
  await page.getByRole('button', { name: 'Toggle' }).dispatchEvent('click');
  await page.locator('#second').scrollIntoViewIfNeeded();
  await expect(frames(page, 'second')).toHaveCount(1);
  await click(page, 'Toggle');
  await show(page);
  await click(page, 'Other link');
  await expect(frames(page, 'first')).toHaveAttribute('src', /ada\/third/);
  expect((await sources(page, 'first'))[0][1]).toMatchObject({ embed: '-1' });
});

test('loads the booking page again only when it changes, and keeps its look', async ({ page }) => {
  await page.goto('/cal?namespace=mine');
  await show(page);
  await expect(frames(page, 'first')).toHaveAttribute('data-ui', '["light"]');
  await frames(page, 'first').evaluate((frame) => (frame.id = 'old'));
  await click(page, 'Same link');
  await click(page, 'Dark');
  await expect(page.locator('#old')).toHaveAttribute('data-ui', '["light","dark"]');

  await click(page, 'Other link');
  await expect(page.locator('#old')).toHaveCount(0);
  await expect(frames(page, 'first')).toHaveAttribute('data-ui', '["dark"]');
  expect(await sources(page, 'first')).toEqual([
    ['https://app.cal.com/ada/third/embed', { name: 'Ada', theme: 'light', embedType: 'inline', embed: 'mine' }]
  ]);

  await click(page, 'Toggle');
  await click(page, 'No look');
  await click(page, 'Toggle');
  await expect.poll(async () => (await log(page)).filter((entry) => entry === 'first linkReady').length).toBe(3);
  await expect(frames(page, 'first')).toHaveAttribute('data-ui', '[]');
});

test('tells what happens, until the component is gone', async ({ page }) => {
  await page.goto('/cal?namespace=mine');
  await show(page);
  await click(page, 'Listen');
  await expect.poll(async () => (await log(page)).length).toBeGreaterThan(1);
  const fire = (type: string) =>
    page.evaluate((type) => (window as unknown as { fire: (...args: string[]) => void }).fire('mine', type), type);
  const before = (await log(page)).length;
  await fire('__dimensionChanged');
  await fire('bookingSuccessfulV2');
  await expect.poll(async () => (await log(page)).slice(before)).toEqual(['first bookingSuccessfulV2']);

  await click(page, 'Toggle');
  await fire('linkReady');
  await expect.poll(async () => (await log(page)).slice(before + 1)).toEqual(['api linkReady']);
  await click(page, 'Toggle');
  await expect(frames(page, 'first')).toHaveCount(1);
});

test('shows the booking page again after client-side navigations', async ({ page }) => {
  await page.goto('/cal');
  await show(page);
  await page.getByRole('link', { name: 'Popup' }).click();
  await page.getByRole('link', { name: 'Inline' }).click();
  await show(page);
  await expect(scripts(page)).toHaveCount(1);
});

test('draws nothing when the script arrives after the component is gone', async ({ page }) => {
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route(EMBED, async (route) => {
    await held;
    await route.fulfill({ contentType: 'text/javascript', body: embed });
  });
  await page.goto('/cal?namespace=mine');
  await page.locator('#second').scrollIntoViewIfNeeded();
  await expect(scripts(page)).toHaveCount(1);
  await click(page, 'Toggle');
  answer();
  await expect(frames(page, 'second')).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { calls: string[][] }).calls.map(([ns]) => ns))).not.toContain(
    'mine'
  );
});

test('opens a popup at the first click', async ({ page }) => {
  await page.goto('/calPopup');
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Book');
  await expect(page.locator('cal-modal-box')).toHaveText('ada/popup');
});

test('reports that the script is blocked and tries again', async ({ page }) => {
  await page.route(EMBED, (route) => route.abort(), { times: 2 });
  await page.goto('/cal');
  await page.locator('#second').scrollIntoViewIfNeeded();
  const failed = 'svelte-third-parties: the script of Cal.com failed to load';
  await expect.poll(() => log(page)).toEqual([`error ${failed}`]);

  await page.getByRole('link', { name: 'Popup' }).click();
  await click(page, 'Book');
  await expect.poll(() => log(page)).toEqual([`Error: ${failed}`]);
  await click(page, 'Book');
  await expect(page.locator('cal-modal-box')).toHaveText('ada/popup');
});

/** Puts the snippet that Cal.com gives out into the page. */
async function addSnippet(page: Page) {
  // The order of work of the snippet that Cal.com gives out: the first call creates `ns` and adds the script
  await page.addInitScript((url) => {
    type Queue = ((...args: unknown[]) => void) & { q: unknown[] };
    type Snippet = Queue & { loaded?: boolean; ns: Record<string, Queue> };
    const scope = window as unknown as { Cal: Snippet };
    scope.Cal = ((...args: unknown[]) => {
      const cal = scope.Cal;
      if (!cal.loaded) {
        cal.ns = {};
        cal.q = cal.q || [];
        document.head.appendChild(document.createElement('script')).src = url;
        cal.loaded = true;
      }
      if (args[0] === 'init' && typeof args[1] === 'string') {
        const api: Queue = Object.assign((...own: unknown[]) => void api.q.push(own), { q: [] as unknown[] });
        cal.ns[args[1]] = cal.ns[args[1]] || api;
        cal.ns[args[1]].q.push(args);
        cal.q.push(['initNamespace', args[1]]);
      } else cal.q.push(args);
    }) as Snippet;
  }, EMBED);
}

test('uses the script of a snippet that the page already has', async ({ page }) => {
  await addSnippet(page);
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route(EMBED, async (route) => {
    await held;
    await route.fulfill({ contentType: 'text/javascript', body: embed });
  });
  await page.goto('/cal?namespace=mine');
  await page.locator('#second').scrollIntoViewIfNeeded();
  await expect(scripts(page)).toHaveCount(1);
  await click(page, 'Other link');
  answer();
  await show(page);
  expect((await sources(page, 'first'))[0][0]).toBe('https://app.cal.com/ada/third/embed');
  await expect(scripts(page)).toHaveCount(1);
});

test('leaves the embed script of another service alone', async ({ page }) => {
  const other = 'https://www.tiktok.com/embed.js';
  await page.route(other, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto('/cal');
  await page.evaluate(
    (src) =>
      new Promise((resolve) => {
        const script = Object.assign(document.createElement('script'), { src, onload: resolve });
        document.head.append(script);
      }),
    other
  );
  await page.locator('#second').scrollIntoViewIfNeeded();
  await expect(frames(page, 'second')).toHaveCount(1, { timeout: 2000 });
  await expect(page.locator(`script[src="${other}"]`)).toHaveCount(1);
});

test('loads the script itself when that of a snippet fails', async ({ page }) => {
  await addSnippet(page);
  await page.route(EMBED, (route) => route.abort(), { times: 1 });
  await page.goto('/cal?namespace=mine');
  await show(page);
  await expect(scripts(page)).toHaveCount(1);
});
