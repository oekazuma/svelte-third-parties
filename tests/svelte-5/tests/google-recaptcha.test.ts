import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

interface StandIn {
  hold: boolean;
  fake: Record<'answer' | 'expire' | 'fail', (id: number) => void> & {
    clients: { options: Record<string, unknown> }[];
  };
}

const API = 'https://www.google.com/recaptcha/api.js?render=explicit';
const MAIN = 'https://www.gstatic.com/recaptcha/releases/1/recaptcha__en.js';

/** Like the real `api.js`, it only adds the script with the code and queues the callbacks of `ready` until then. */
const loader = (enterprise: boolean) => `(() => {
  const queue = (window.___grecaptcha_cfg ??= { fns: [] }).fns;
  const root = (window.grecaptcha ??= {});
  const api = ${enterprise} ? (root.enterprise ??= {}) : root;
  api.ready ??= (callback) => queue.push(callback);
  const script = document.createElement('script');
  script.src = '${MAIN}';
  script.crossOrigin = 'anonymous';
  document.head.append(script);
})();`;

/** Behaves as the real one was measured to do with the public test key. */
const main = `(() => {
  const clients = [];
  let tokens = 0;
  const find = (id) => {
    if (!clients[id].container.isConnected) throw new Error('reCAPTCHA client element has been removed: ' + id);
    return clients[id];
  };
  const answer = (id) => {
    const client = clients[id];
    client.timer = undefined;
    client.response = 'token' + ++tokens;
    client.container.querySelector('textarea').value = client.response;
    client.options.callback(client.response);
  };
  const reset = (id) => {
    const client = find(id);
    clearTimeout(client.timer);
    Object.assign(client, { timer: undefined, response: '' });
    client.container.querySelector('textarea').value = '';
  };
  const api = {
    ready: (callback) => callback(),
    render(container, options) {
      if (!options.sitekey) throw new Error('Missing required parameters: sitekey');
      if (container.childNodes.length) throw new Error('reCAPTCHA has already been rendered in this element');
      const id = clients.length;
      container.innerHTML = '<iframe name="a-' + id + '"></iframe><textarea name="g-recaptcha-response"></textarea>';
      clients.push({ container, options, response: '' });
      return id;
    },
    // Without a reset it gives neither a second token nor a call of the callback.
    async execute(id, { action } = {}) {
      const client = find(id);
      if (client.options.sitekey === 'wrong') {
        client.options['error-callback']?.();
        throw new Error();
      }
      // A key that gives a score answers every call
      if (client.options.sitekey === 'score') {
        return new Promise((resolve) => window.hold || setTimeout(() => resolve('token' + ++tokens + ' ' + action), 50));
      }
      if (client.response || client.timer) return '';
      if (!document.querySelector('iframe[name="c-' + id + '"]')) {
        document.body.append(document.createElement('div'));
        document.body.lastChild.innerHTML = '<div><iframe name="c-' + id + '"></iframe></div>';
      }
      client.timer = window.hold ? -1 : setTimeout(answer, 100, id);
    },
    getResponse: (id) => find(id).response,
    reset
  };
  Object.assign(grecaptcha.enterprise ?? grecaptcha, api);
  window.fake = {
    answer,
    clients,
    expire: (id) => (reset(id), clients[id].options['expired-callback']()),
    fail: (id) => clients[id].options['error-callback']()
  };
  ___grecaptcha_cfg.fns.forEach((callback) => callback());
})();`;

test.beforeEach(async ({ page }) => {
  for (const [url, body] of [
    ['https://www.google.com/recaptcha/api.js*', loader(false)],
    ['https://www.recaptcha.net/recaptcha/enterprise.js*', loader(true)],
    [MAIN, main]
  ]) {
    await page.route(url, (route) =>
      route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body })
    );
  }
});

/** Clicks without the pointer events that a visitor causes. */
const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).evaluate((button) => (button as HTMLButtonElement).click());

/** Calls a function of the stand-in, as the visitor or Google would. */
const fake = (page: Page, name: 'answer' | 'expire' | 'fail', id: number) =>
  page.evaluate(({ name, id }) => (window as unknown as StandIn).fake[name](id), { name, id });

const log = async (page: Page) => ((await page.locator('output').textContent()) ?? '').split(', ').filter(Boolean);
const loaders = (page: Page) => page.locator('script[src*="/recaptcha/"][src*="render=explicit"]');
const show = async (page: Page) => {
  await page.locator('#captcha').scrollIntoViewIfNeeded();
  await expect(page.locator('#captcha iframe')).toHaveCount(1);
};

test('keeps room for the checkbox and loads it near the viewport', async ({ page }) => {
  await page.goto('/recaptcha');
  const sizes = () =>
    page.evaluate(() =>
      ['captcha', 'compact'].map((id) => {
        const { minWidth, height } = getComputedStyle(document.getElementById(id)!);
        return [minWidth, height];
      })
    );
  expect(await sizes()).toEqual([
    ['304px', '78px'],
    ['164px', '144px']
  ]);
  await expect(page.locator('#captcha')).toHaveClass(/(^| )mine( |$)/);
  // daisyUI draws a box around everything with this class
  await expect(page.locator('#captcha')).not.toHaveClass(/(^| )checkbox( |$)/);
  await expect(loaders(page)).toHaveCount(0);

  await show(page);
  await expect(loaders(page)).toHaveCount(1);
  await expect(loaders(page)).toHaveAttribute('src', API);
  expect(await loaders(page).evaluate((script: HTMLScriptElement) => script.nonce)).toBe('abc');
  await expect(page.locator('#compact iframe')).toHaveCount(1);
  const options = await page.evaluate(() =>
    (window as unknown as StandIn).fake.clients.map((client) => client.options)
  );
  expect(options).toContainEqual(
    expect.objectContaining({ sitekey: 'key', theme: 'light', hl: 'ja', tabindex: 3, action: 'login', size: 'normal' })
  );
});

/** The two widgets of the page are created in any order. */
const idOf = (page: Page) =>
  page.locator('#captcha iframe').evaluate((frame) => Number((frame as HTMLIFrameElement).name.slice(2)));

test('passes the token on, also to the form, and tells when it is gone', async ({ page }) => {
  await page.goto('/recaptcha');
  await click(page, 'Read value');
  await show(page);
  const id = await idOf(page);
  await fake(page, 'answer', id);
  await click(page, 'Read form');
  await click(page, 'Read value');
  await fake(page, 'expire', id);
  await fake(page, 'answer', id);
  await click(page, 'Reset');
  await click(page, 'Read value');
  await click(page, 'Own expired');
  await fake(page, 'expire', id);
  await fake(page, 'fail', id);
  await expect
    .poll(() => log(page))
    .toEqual([
      'value null of null',
      'change token1',
      'form token1',
      `value token1 of ${id}`,
      'change null',
      'change token2',
      `value  of ${id}`,
      'expired',
      expect.stringMatching(/^error /)
    ]);
});

test('draws a new checkbox when its look changes, and survives a missing key', async ({ page }) => {
  await page.goto('/recaptcha');
  await show(page);
  await fake(page, 'answer', await idOf(page));
  const before = await idOf(page);
  await click(page, 'Dark');
  await expect.poll(() => idOf(page)).not.toBe(before);
  await expect(page.locator('#captcha iframe')).toHaveCount(1);
  await expect.poll(() => log(page)).toEqual(['change token1', 'change null']);
  expect(
    await page.evaluate((id) => (window as unknown as StandIn).fake.clients[id].options.theme, await idOf(page))
  ).toBe('dark');

  await click(page, 'No key');
  await expect(page.locator('#captcha iframe')).toHaveCount(0);
  await expect.poll(async () => (await log(page)).at(-1)).toMatch(/^error .*sitekey/);
  await click(page, 'Read value');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('value null of null');
});

test('keeps the checkbox and its token when the page spreads a new object with the same values', async ({ page }) => {
  await page.goto('/recaptcha');
  await show(page);
  const id = await idOf(page);
  await fake(page, 'answer', id);
  await click(page, 'Same look');
  await page.waitForTimeout(200);
  expect(await idOf(page)).toBe(id);
  expect(await log(page)).toEqual(['change token1']);
});

test('does not run an effect of the page again', async ({ page }) => {
  await page.goto('/recaptchaInvisible?effect');
  await expect.poll(async () => (await log(page)).at(-1)).toMatch(/^effect token/);
  await page.waitForTimeout(200);
  expect(await log(page)).toEqual(['change token1', 'effect token1']);
});

test('gives a new token each time, and loads at once when the page needs one', async ({ page }) => {
  await page.goto('/recaptchaInvisible');
  await page.waitForTimeout(200);
  await expect(loaders(page)).toHaveCount(0);
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['change token1', 'first token1']);
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['change token1', 'first token1', 'change token2', 'first token2']);
  await click(page, 'Execute');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('change token3');
  await expect(loaders(page)).toHaveCount(1);
});

test('waits for the visitor when it has a trigger', async ({ page }) => {
  await page.goto('/recaptchaInvisible');
  await expect(loaders(page)).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(loaders(page)).toHaveCount(1);
  await expect(page.locator('iframe[name="a-0"]')).toHaveCount(1);
  expect(await log(page)).toEqual([]);
});

test('a later call takes the place of one that still waits', async ({ page }) => {
  await page.goto('/recaptchaInvisible');
  await click(page, 'Send twice');
  await expect
    .poll(() => log(page))
    .toEqual([expect.stringMatching(/^first failed: /), 'change token1', 'second token1']);
});

test('keeps a call that starts inside of a callback apart from the one that ends', async ({ page }) => {
  await page.goto('/recaptchaInvisible');
  await click(page, 'Send again from the callback');
  await expect.poll(() => log(page)).toEqual(['change token1', 'first token1', 'change token2', 'again token2']);

  await hold(page, true);
  await click(page, 'Send again from the callback');
  await expect(page.locator('iframe[name="c-0"]')).toHaveCount(1);
  await hold(page, false);
  await fake(page, 'fail', 0);
  await fake(page, 'answer', 0);
  await expect
    .poll(async () => (await log(page)).slice(4))
    .toEqual(['error', expect.stringMatching(/^first failed: /), 'change token3', 'again token3']);
});

test('starts to load again inside of the callback of a failure', async ({ page }) => {
  await page.route(API, (route) => route.abort(), { times: 1 });
  await page.goto('/recaptchaInvisible');
  await click(page, 'Send again from the callback');
  await expect
    .poll(() => log(page))
    .toEqual(['error', expect.stringMatching(/^first failed: /), 'change token1', 'again token1']);
});

test('gives up on a script of the page that failed before, and loads it again', async ({ page }) => {
  await page.clock.install();
  await page.route(MAIN, (route) => route.abort(), { times: 1 });
  await page.route('**/recaptchaInvisible', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()).replace('<head>', `<head><script src="${API}"></script>`)
    });
  });
  await page.goto('/recaptchaInvisible');
  await click(page, 'Send');
  await expect(page.locator('script[src*="/recaptcha/releases/"]')).toHaveCount(1);
  expect(await log(page)).toEqual([]);
  await page.clock.fastForward(10_000);
  await expect.poll(() => log(page)).toEqual(['error', expect.stringMatching(/^first failed: /)]);
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('first token1');
  await expect(loaders(page)).toHaveCount(1);
});

/** Lets a call wait until the test is ready for its answer, as when Google shows a challenge. */
const hold = (page: Page, held: boolean) =>
  page.evaluate((held) => void ((window as unknown as StandIn).hold = held), held);

test('still answers when the widget is drawn again while it waits', async ({ page }) => {
  await page.goto('/recaptchaInvisible');
  await hold(page, true);
  await click(page, 'Send');
  await expect(page.locator('iframe[name="c-0"]')).toHaveCount(1);
  await hold(page, false);
  await click(page, 'Move badge');
  await expect(page.locator('iframe[name="c-1"]')).toHaveCount(1);
  await expect(page.locator('iframe[name="c-0"]')).toHaveCount(0);
  await expect.poll(async () => (await log(page)).at(-1)).toMatch(/^first token/);
});

test('ends a call and takes the challenge away when the component goes away', async ({ page }) => {
  await page.goto('/recaptchaInvisible');
  await hold(page, true);
  await click(page, 'Send');
  await expect(page.locator('iframe[name="c-0"]')).toHaveCount(1);
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await click(page, 'Toggle');
  await expect.poll(() => log(page)).toEqual([expect.stringMatching(/^first failed: /)]);
  await expect(page.locator('iframe')).toHaveCount(0);

  await hold(page, false);
  await click(page, 'Toggle');
  await click(page, 'Remove and send');
  await expect.poll(async () => (await log(page)).at(-1)).toMatch(/^late failed: /);
  await click(page, 'Toggle');
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).at(-1)).toMatch(/^first token/);
  await expect(loaders(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('fails without a key, and works once there is one', async ({ page }) => {
  await page.goto('/recaptchaInvisible');
  await click(page, 'Toggle key');
  for (const count of [2, 4]) {
    await click(page, 'Send');
    await expect.poll(async () => (await log(page)).length).toBe(count);
    expect((await log(page)).at(-1)).toMatch(/^first failed: .*sitekey/);
  }
  await click(page, 'Toggle key');
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('first token1');
});

for (const [name, url] of [
  ['the script', 'https://www.google.com/recaptcha/api.js*'],
  ['the script that it adds', MAIN]
]) {
  test(`reports that ${name} is blocked and tries again`, async ({ page }) => {
    await page.route(url, (route) => route.abort());
    await page.goto('/recaptchaInvisible');
    for (const count of [1, 2]) {
      await click(page, 'Send');
      await expect
        .poll(() => log(page))
        .toEqual(Array.from({ length: count }, () => ['error', expect.stringMatching(/^first failed: /)]).flat());
    }
    await page.unroute(url);
    await page.route(url, (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        headers: { 'access-control-allow-origin': '*' },
        body: url === MAIN ? main : loader(false)
      })
    );
    await click(page, 'Send');
    await expect.poll(async () => (await log(page)).at(-1)).toBe('first token1');
  });
}

test('gives a token for each action, with one script for both types', async ({ page }) => {
  await page.goto('/recaptchaScore?both');
  await expect(page.locator('body > div:last-child iframe[name^="a-"]')).toHaveCount(1);
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['token1 login']);
  await click(page, 'Send two');
  await expect.poll(() => log(page)).toEqual(['token1 login', 'token2 one', 'token3 two']);
  await expect(loaders(page)).toHaveCount(1);
  await expect(loaders(page)).toHaveAttribute('src', API);
  expect(await loaders(page).evaluate((script: HTMLScriptElement) => script.nonce)).toBe('abc');
  const options = await page.evaluate(() =>
    (window as unknown as StandIn).fake.clients.map((client) => client.options)
  );
  expect(options).toHaveLength(2);
  expect(options).toContainEqual({ sitekey: 'score', size: 'invisible', hl: 'ja', theme: 'light' });
});

test('verifies on its own when it appears and when it has to, but not for a new handler', async ({ page }) => {
  await page.goto('/recaptchaScore?verify&container');
  await expect.poll(() => log(page)).toEqual(['verify token1 view']);
  await click(page, 'Refresh');
  await expect.poll(() => log(page)).toEqual(['verify token1 view', 'verify token2 view']);
  await click(page, 'Other handler');
  await page.waitForTimeout(200);
  await click(page, 'Other action');
  await expect.poll(() => log(page)).toEqual(['verify token1 view', 'verify token2 view', 'renamed token3 buy']);
});

test('shows the badge in an element of the page, also when that comes back', async ({ page }) => {
  await page.goto('/recaptchaScore?container');
  const badge = page.locator('#place iframe');
  await expect(badge).toHaveCount(1);
  const last = () => page.evaluate(() => (window as unknown as StandIn).fake.clients.at(-1)!.options);
  expect(await last()).toMatchObject({ badge: 'inline', theme: 'light' });
  await click(page, 'Same parameters');
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => (window as unknown as StandIn).fake.clients.length)).toBe(1);
  await click(page, 'Dark');
  await expect.poll(async () => (await last()).theme).toBe('dark');
  await expect(badge).toHaveCount(1);

  await click(page, 'Toggle place');
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual([expect.stringMatching(/^login failed: .*place/)]);
  await click(page, 'Toggle place');
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('token1 login');
  await expect(badge).toHaveCount(1);
});

test('ends the calls for a score when the provider goes away', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/recaptchaScore?verify');
  await expect.poll(() => log(page)).toEqual(['verify token1 view']);
  await hold(page, true);
  await click(page, 'Send');
  await page.waitForTimeout(100);
  await click(page, 'Toggle');
  await expect.poll(async () => (await log(page)).at(-1)).toMatch(/^login failed: .*removed/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await hold(page, false);
  await click(page, 'Toggle');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('verify token2 view');
  expect(errors).toEqual([]);
});

test('ends a call at once when the provider goes away while the script loads', async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(MAIN, async (route) => {
    await held;
    await route.fallback();
  });
  await page.goto('/recaptchaScore?trigger');
  await click(page, 'Send');
  await expect(loaders(page)).toHaveCount(1);
  await click(page, 'Toggle');
  await expect.poll(() => log(page)).toEqual([expect.stringMatching(/^login failed: .*removed/)]);

  release();
  await page.waitForFunction(() => 'fake' in window);
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('waits with the score for the visitor or for a call', async ({ page }) => {
  await page.goto('/recaptchaScore?trigger');
  await page.waitForTimeout(200);
  await expect(loaders(page)).toHaveCount(0);
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['token1 login']);

  await page.goto('/recaptchaScore?trigger');
  await page.keyboard.press('Tab');
  await expect(page.locator('iframe[name^="a-"]')).toHaveCount(1);
  expect(await log(page)).toEqual([]);
});

test('tells why there is no score, and recovers', async ({ page }) => {
  await page.route(API, (route) => route.abort(), { times: 2 });
  await page.goto('/recaptchaScore?verify');
  await expect.poll(() => log(page)).toEqual(['verify failed: reCAPTCHA failed to load']);
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('login failed: reCAPTCHA failed to load');
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('token1 login');
  await click(page, 'Toggle key');
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).at(-1)).toMatch(/^login failed: .*did not accept the key/);
  await click(page, 'Toggle key');
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('token2 login');
});

test('does not take an empty token of another type of key for a score', async ({ page }) => {
  await page.goto('/recaptchaScore?key=key');
  await click(page, 'Send two');
  await expect
    .poll(() => log(page))
    .toEqual([
      expect.stringMatching(/^one failed: .*gives a score/),
      expect.stringMatching(/^two failed: .*gives a score/)
    ]);
});

test('gives a score with reCAPTCHA Enterprise', async ({ page }) => {
  await page.goto('/recaptchaScore?enterprise');
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['token1 login']);
  await expect(loaders(page)).toHaveAttribute('src', /^https:\/\/www\.recaptcha\.net\/recaptcha\/enterprise\.js/);
});

test('uses reCAPTCHA Enterprise from recaptcha.net', async ({ page }) => {
  await page.goto('/recaptchaInvisible?enterprise');
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('first token1');
  await expect(loaders(page)).toHaveAttribute(
    'src',
    'https://www.recaptcha.net/recaptcha/enterprise.js?render=explicit'
  );
});
