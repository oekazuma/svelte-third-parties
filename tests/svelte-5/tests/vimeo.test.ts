import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const THUMBNAIL = 'https://i.vimeocdn.com/video/1-d_1280';

/** Stands in for the player, which takes commands after its `ready` message, and for its SDK. */
async function stubVimeo(page: Page, readyDelay = 50) {
  await page.route('https://player.vimeo.com/video/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><script>
        const names = new Set();
        const send = (message) => parent.postMessage(message, '*');
        const emit = (event) => names.has(event) && send({ event, data: { seconds: 0 } });
        let isReady = false;
        addEventListener('message', ({ data: { method, value } }) => {
          if (method === 'ping' && isReady) send({ method });
          if (method === 'addEventListener') names.add(value);
          if (method === 'removeEventListener') names.delete(value);
          if (method !== 'play' && method !== 'pause') return;
          const isPlaying = method === 'play';
          document.documentElement.dataset.plays = Number(document.documentElement.dataset.plays ?? 0) + isPlaying;
          emit(method);
        });
        setTimeout(() => {
          isReady = true;
          send(JSON.stringify({ event: 'ready' }));
          addEventListener('click', () => emit('play'));
          document.documentElement.dataset.ready = '';
        }, ${readyDelay});
      </script>`
    })
  );
  await page.route('https://player.vimeo.com/api/player.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
      body: `const players = new WeakMap();
      globalThis.Vimeo = {
        Player: class {
          constructor(iframe) {
            if (players.has(iframe)) return players.get(iframe);
            globalThis.created = true;
            players.set(iframe, this);
            this.iframe = iframe;
            this.listeners = [];
            this.isReady = new Promise((resolve) => {
              addEventListener('message', ({ source, data }) => {
                if (source !== iframe.contentWindow) return;
                if (typeof data === 'string' || data.method === 'ping') resolve();
                else for (const [name, listener] of this.listeners) if (name === data.event) listener(data.data);
              });
            });
            this.post('ping');
          }
          ready() { return this.isReady; }
          post(method, value) { this.iframe.contentWindow?.postMessage({ method, value }, '*'); }
          on(name, listener) { this.listeners.push([name, listener]); this.post('addEventListener', name); }
          off(name, listener) {
            this.listeners = this.listeners.filter((entry) => entry[0] !== name || entry[1] !== listener);
            if (!this.listeners.some((entry) => entry[0] === name)) this.post('removeEventListener', name);
          }
          pause() { this.post('pause'); }
          destroy() { globalThis.destroyed = true; }
        }
      };`
    })
  );
  await page.route('https://vimeo.com/api/oembed.json?**', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { title: 'The Mountain', thumbnail_url: THUMBNAIL }
    })
  );
}

/** Keeps the SDK from loading until the returned function is called. */
async function holdSdk(page: Page): Promise<() => void> {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route('https://player.vimeo.com/api/player.js', async (route) => {
    await released;
    await route.fallback();
  });
  return () => release();
}

const player = (page: Page) => page.frameLocator('iframe').locator('html');

const pretendIPhone = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperties(navigator, { vendor: { value: 'Apple Computer, Inc.' }, maxTouchPoints: { value: 5 } });
  });

test('the server renders a link to the video and the given poster', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/vimeo');
  await expect(page.getByRole('link', { name: 'Play "The Mountain"' })).toHaveAttribute(
    'href',
    'https://vimeo.com/22439234/8272103f6e'
  );
  await expect(page.locator('.custom')).toHaveCSS('height', '300px');

  await page.goto('/vimeoPoster');
  await expect(page.locator('img')).toHaveAttribute('src', '/poster.jpg');
  await context.close();
});

test('shows the thumbnail and loads the player on click', async ({ page }) => {
  await stubVimeo(page);
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/vimeo');

  await expect(page.locator('img')).toHaveAttribute('src', THUMBNAIL);
  const lookup = new URL(requests.find((url) => url.startsWith('https://vimeo.com/api/'))!);
  expect(lookup.searchParams.get('url')).toBe('https://vimeo.com/22439234/8272103f6e');
  expect(Number(lookup.searchParams.get('width'))).toBeGreaterThan(300);

  const button = page.getByRole('button', { name: 'Play "The Mountain"' });
  await button.hover();
  await expect(page.locator('link[rel=preconnect][href="https://player.vimeo.com"]')).toHaveCount(1);
  await expect(page.locator('iframe')).toHaveCount(0);

  await button.click();
  const iframe = page.locator('iframe');
  await expect(iframe).toHaveAttribute('src', 'https://player.vimeo.com/video/22439234?h=8272103f6e&loop=1&dnt=1');
  await expect(iframe).toHaveAttribute('title', 'The Mountain');
  await expect(iframe).toBeFocused();
  await expect(player(page)).toHaveAttribute('data-plays', '1');
  await expect(button).toHaveCount(0);
  expect(requests).not.toContain('https://player.vimeo.com/api/player.js');

  await page.getByRole('button', { name: 'Change video' }).click();
  await expect(button).toBeVisible();
  await expect(iframe).toHaveCount(0);

  await page.getByRole('button', { name: 'Change video' }).click();
  await expect(page.locator('a, iframe, button.play')).toHaveCount(1);
  await expect(button).toBeVisible();
});

test('iPhone shows the player itself as soon as it is ready', async ({ page }) => {
  await pretendIPhone(page);
  await stubVimeo(page);
  await page.goto('/vimeoEvents');
  await expect(page.locator('iframe')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Play' })).toHaveCount(0);
  await expect(page.locator('img')).toHaveCount(0);
  await expect(page.locator('iframe')).not.toHaveAttribute('inert');
  await expect(player(page)).not.toHaveAttribute('data-plays');

  await player(page).click();
  await expect(page.locator('output')).toHaveText('first play 0 function');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.locator('output')).toHaveText('first play 0 function, first pause');
  await expect(player(page)).toHaveAttribute('data-plays', '0');
});

test('iPhone starts the video by itself after a tap that came too early', async ({ page }) => {
  await pretendIPhone(page);
  await stubVimeo(page, 1000);
  await page.goto('/vimeo');
  await expect(page.locator('iframe')).toHaveAttribute('inert');
  await page.getByRole('button', { name: /^Play/ }).click();
  await expect(page.locator('iframe')).not.toHaveAttribute('inert');
  await expect(player(page)).toHaveAttribute('data-plays', '1');
});

test('a poster of your own keeps the page from asking Vimeo before the click', async ({ page }) => {
  await stubVimeo(page);
  const hosts = new Set<string>();
  page.on('request', (request) => hosts.add(new URL(request.url()).hostname));
  await page.goto('/vimeoPoster');
  const button = page.getByRole('button', { name: 'Play' });
  await expect(button).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect([...hosts]).toEqual(['localhost']);

  await button.click();
  await expect(page.locator('iframe')).toHaveAttribute('src', 'https://player.vimeo.com/video/22439234?dnt=0');
  await expect(page.locator('iframe')).toHaveAttribute('title', 'Our product');
});

test('plays without a thumbnail when Vimeo does not return one', async ({ page }) => {
  const errors: unknown[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await stubVimeo(page);
  await page.route('https://vimeo.com/api/oembed.json?**', (route) => route.fulfill({ status: 404 }));
  await page.goto('/vimeo');
  await page.getByRole('button', { name: /^Play/ }).click();
  await expect(player(page)).toHaveAttribute('data-plays', '1');
  await expect(page.locator('img')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('calls the current event handlers and gives access to the player', async ({ page }) => {
  await stubVimeo(page);
  await page.goto('/vimeoEvents');
  const log = page.locator('output');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(log).toHaveText('first play 0 function');

  await page.getByRole('button', { name: 'Change handlers' }).click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(log).toHaveText('first play 0 function, second pause');
  await expect(player(page)).toHaveAttribute('data-plays', '1');

  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(await page.evaluate(() => 'destroyed' in window)).toBe(true);
});

test('getPlayer starts the video', async ({ page }) => {
  await stubVimeo(page);
  await page.goto('/vimeoEvents');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(player(page)).toHaveAttribute('data-plays', '1');
  await expect(page.locator('output')).toContainText('first play 0 function');
});

test('creates no player when the SDK arrives after the component is gone', async ({ page }) => {
  await stubVimeo(page);
  const release = await holdSdk(page);
  await page.goto('/vimeoEvents');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('iframe')).toHaveCount(1);
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  release();
  await page.waitForFunction(() => 'Vimeo' in window);
  expect(await page.evaluate(() => 'created' in window)).toBe(false);
});

test('waits for handlers that change while the SDK loads', async ({ page }) => {
  await stubVimeo(page);
  const release = await holdSdk(page);
  await page.goto('/vimeoEvents');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('iframe')).toHaveCount(1);
  await page.getByRole('button', { name: 'Change handlers' }).click();
  await expect(player(page)).toHaveAttribute('data-ready');
  await expect(player(page)).not.toHaveAttribute('data-plays');
  release();
  await expect(page.locator('output')).toHaveText('second play 0 function');
});

test('getPlayer does not return the player of another video', async ({ page }) => {
  await pretendIPhone(page);
  await stubVimeo(page);
  await page.goto('/vimeoEvents');
  await expect(page.locator('iframe')).toHaveCount(1);
  await page.getByRole('button', { name: 'Pause and change video' }).click();
  await expect(page.locator('output')).toHaveText('no player');
  await expect(page.locator('iframe')).toHaveAttribute('src', /59777392/);
});

test('still plays when a content blocker stops the player SDK', async ({ page }) => {
  const errors: unknown[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await stubVimeo(page);
  await page.route('https://player.vimeo.com/api/player.js', (route) => route.abort());
  await page.goto('/vimeoEvents');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(player(page)).toHaveAttribute('data-plays', '1');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.locator('output')).toHaveText('no player');
  expect(errors).toEqual([]);
});
