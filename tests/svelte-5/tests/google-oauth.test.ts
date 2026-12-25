import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

interface StandIn {
  empty: boolean;
  /** Google opens no window. */
  blocked: boolean;
  fake: {
    configs: Record<string, unknown>[];
    prompts: number;
    cookie: string;
    loggedOut?: object;
    clients: number;
    requests: Record<string, unknown>[];
  };
}

const API = 'https://accounts.google.com/gsi/client';

/** Behaves as the real one was measured to do. */
const api = `(() => {
  const configs = [];
  let last;
  let credentials = 0;
  const respond = (client, more) =>
    client.config.callback({
      credential: window.empty ? undefined : 'credential' + ++credentials,
      clientId: client.config.client_id,
      ...more
    });
  window.fake = { configs, prompts: 0, clients: 0, requests: [] };

  // All requests for access share one window. A client that has lost it to another one says that it was closed.
  const waiting = new Set();
  const open = (type, config, request) => {
    window.fake.requests.push({ type, ...request });
    if (window.blocked) return config.error_callback?.({ type: 'popup_failed_to_open' });
    waiting.add(config);
    const box = document.getElementById('google') ?? document.createElement('div');
    box.id = 'google';
    box.replaceChildren(
      ...['Allow', 'Deny', 'Close'].map((name) => {
        const button = document.createElement('button');
        button.textContent = name;
        button.onclick = () => {
          box.remove();
          if (name !== 'Close') {
            waiting.delete(config);
            config.callback(name === 'Deny' ? { error: 'access_denied' } : { [type]: type, scope: request.scope });
          }
          for (const { error_callback } of waiting) error_callback?.({ type: 'popup_closed' });
          waiting.clear();
        };
        return button;
      })
    );
    document.body.append(box);
  };
  const client = (type, config) => {
    if (!config.scope) throw new Error('Missing required parameter scope.');
    window.fake.clients++;
    return (override) => open(type, config, { ...config, ...override });
  };
  window.google = Object.assign(window.google ?? {}, {
    accounts: {
      oauth2: {
        initTokenClient: (config) => ({ requestAccessToken: client('access_token', config) }),
        initCodeClient: (config) => ({ requestCode: client('code', config) })
      },
      id: {
        // Each call makes a client of its own. The buttons keep theirs, everything else uses the last one.
        initialize(config) {
          last = { config, index: configs.push(config) - 1 };
        },
        renderButton(parent, options) {
          if (!last) return console.warn('Failed to render button before calling initialize().');
          const client = last;
          const button = document.createElement('div');
          button.role = 'button';
          button.textContent = 'Google';
          button.dataset.client = client.index;
          // The iframe that Google draws is larger than the button in it
          const height = { large: 40, medium: 32, small: 20 }[options.size];
          button.style.cssText = 'height: 44px; margin: ' + (height - 44) / 2 + 'px -10px';
          button.dataset.options = JSON.stringify(options);
          button.onclick = () => {
            options.click_listener?.();
            respond(client, { select_by: 'btn', ...(options.state && { state: options.state }) });
          };
          parent.replaceChildren(button);
        },
        prompt(listener) {
          const client = last;
          window.fake.prompts++;
          window.fake.cookie = document.cookie;
          client.listener = listener;
          client.box = document.createElement('button');
          client.box.id = 'one-tap';
          client.box.textContent = 'Continue as';
          client.box.onclick = () => {
            client.box.remove();
            client.box = undefined;
            // Chrome does not tell the client ID
            respond(client, { select_by: 'fedcm', clientId: undefined });
          };
          document.body.append(client.box);
        },
        cancel() {
          if (!last?.box) return;
          last.box.remove();
          last.box = undefined;
          last.listener?.({ getDismissedReason: () => 'cancel_called' });
        },
        disableAutoSelect() {
          document.cookie = 'g_state=off';
          window.fake.loggedOut = last?.config;
        }
      }
    }
  });
})();`;

test.beforeEach(async ({ page }) => {
  await page.route(`${API}*`, (route) => route.fulfill({ contentType: 'text/javascript', body: api }));
});

/** Clicks without the pointer events that a visitor causes. */
const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).evaluate((button) => (button as HTMLButtonElement).click());
const log = async (page: Page) => ((await page.locator('output').textContent()) ?? '').split(' | ').filter(Boolean);
const scripts = (page: Page) => page.locator(`script[src^="${API}"]`);
const button = (page: Page, id: string) => page.locator(`#${id} [role=button]`);
const oneTap = (page: Page) => page.locator('#one-tap');
const optionsOf = async (page: Page, id: string) =>
  JSON.parse((await button(page, id).getAttribute('data-options'))!) as Record<string, unknown>;
const configs = (page: Page) =>
  page.evaluate(() => (window as unknown as StandIn).fake.configs.map((config) => JSON.parse(JSON.stringify(config))));
const prompts = (page: Page) => page.evaluate(() => (window as unknown as StandIn).fake.prompts);
/** Those of One Tap as well, for example `state_cookie_domain`, which tells Google where to put its cookie. */
const expectSettingsAtLogout = async (page: Page) =>
  expect(await page.evaluate(() => (window as unknown as StandIn).fake.loggedOut)).toMatchObject({
    client_id: 'id',
    auto_select: true
  });
const show = async (page: Page) => {
  await page.locator('#large').scrollIntoViewIfNeeded();
  await expect(button(page, 'large')).toHaveCount(1);
};

test('keeps room for the button and loads it near the viewport', async ({ page }) => {
  await page.goto('/googleLogin');
  const places = () =>
    page.evaluate(() =>
      ['large', 'medium', 'small'].map((id) => {
        const { offsetTop, offsetHeight } = document.getElementById(id)!;
        return [offsetTop, offsetHeight];
      })
    );
  const reserved = await places();
  expect(reserved.map(([, height]) => height)).toEqual([40, 32, 20]);
  await expect(page.locator('#large')).toHaveClass(/(^| )mine( |$)/);
  await page.waitForTimeout(200);
  await expect(scripts(page)).toHaveCount(0);

  await show(page);
  await expect(scripts(page)).toHaveCount(1);
  const script = await scripts(page).evaluate(({ src, nonce }: HTMLScriptElement) => ({ src, nonce }));
  expect(script).toEqual({ src: `${API}?hl=ja`, nonce: 'abc' });
  expect(await optionsOf(page, 'large')).toEqual({
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'signup_with',
    state: 'here',
    locale: 'ja'
  });
  expect(await optionsOf(page, 'medium')).toEqual({ type: 'standard', size: 'medium', locale: 'fr' });
  expect(await optionsOf(page, 'small')).toEqual({ type: 'icon', size: 'small', locale: 'ja' });
  expect(await log(page)).toEqual(['loaded']);
  await expect(button(page, 'small')).toHaveCount(1);
  expect(await places()).toEqual(reserved);
  // Otherwise the browser gives the iframe a white background on a dark page
  await expect(button(page, 'large')).toHaveCSS('color-scheme', 'light');
});

test('sets Google up once for all buttons, and tells them apart', async ({ page }) => {
  await page.goto('/googleLogin');
  await show(page);
  await expect(button(page, 'medium')).toHaveCount(1);
  expect(await configs(page)).toEqual([{ client_id: 'id' }]);

  await button(page, 'large').click();
  await button(page, 'medium').click();
  expect(await log(page)).toEqual([
    'loaded',
    'click',
    'large {"credential":"credential1","clientId":"id","select_by":"btn","state":"here"}',
    'medium credential2'
  ]);

  await page.evaluate(() => ((window as unknown as StandIn).empty = true));
  await button(page, 'large').click();
  expect((await log(page)).slice(4)).toEqual(['click', 'error']);
});

test('draws a button again only when its look or the client changes', async ({ page }) => {
  await page.goto('/googleLogin');
  await show(page);
  await button(page, 'large').evaluate((element) => (element.id = 'first'));
  await click(page, 'Same look');
  await page.waitForTimeout(200);
  await expect(page.locator('#first')).toHaveCount(1);

  await click(page, 'Blue');
  await expect(page.locator('#first')).toHaveCount(0);
  expect((await optionsOf(page, 'large')).theme).toBe('filled_blue');
  expect(await configs(page)).toHaveLength(1);

  await click(page, 'Other client');
  await expect(button(page, 'large')).toHaveAttribute('data-client', '1');
  await expect(button(page, 'small')).toHaveAttribute('data-client', '1');
  expect(await configs(page)).toEqual([{ client_id: 'id' }, { client_id: 'other' }]);
});

test('works again after the button was away and after a navigation', async ({ page }) => {
  await page.goto('/googleLogin');
  await show(page);
  await click(page, 'Toggle');
  await expect(page.locator('#large')).toHaveCount(0);
  await click(page, 'Toggle');
  await show(page);
  await button(page, 'large').click();
  await expect.poll(async () => (await log(page)).at(-1)).toMatch(/^large/);
  expect(await configs(page)).toHaveLength(1);

  await page.getByRole('link', { name: 'One Tap' }).click();
  await expect(oneTap(page)).toBeVisible();
  await button(page, 'button').click();
  await expect(page.locator('output')).toHaveText('button credential2');
  await page.getByRole('link', { name: 'Buttons' }).click();
  await expect(oneTap(page)).toHaveCount(0);
  await expect(scripts(page)).toHaveCount(1);
});

test('shows One Tap with the same setup as the button', async ({ page }) => {
  await page.goto('/googleOneTap');
  await expect(oneTap(page)).toBeVisible();
  await expect(button(page, 'button')).toHaveCount(1);
  await expect(page.locator('p')).toHaveText('id true');
  expect(await configs(page)).toEqual([{ client_id: 'id', auto_select: true, use_fedcm_for_button: true }]);

  await button(page, 'button').click();
  await oneTap(page).click();
  expect(await log(page)).toEqual(['button credential1', 'one tap credential2 id fedcm']);
});

test('closes One Tap when the page turns it off, and not when it draws itself again', async ({ page }) => {
  await page.goto('/googleOneTap');
  await expect(oneTap(page)).toBeVisible();
  await click(page, 'Same options');
  await page.waitForTimeout(200);
  expect(await log(page)).toEqual([]);

  await click(page, 'Toggle One Tap');
  await expect(oneTap(page)).toHaveCount(0);
  expect(await log(page)).toEqual(['cancel_called']);
  await click(page, 'Toggle One Tap');
  await expect(oneTap(page)).toBeVisible();
  expect(await prompts(page)).toBe(2);
});

test('shows One Tap only after the page has loaded', async ({ page }) => {
  // An image that is slow to arrive
  let arrive = () => {};
  const arrived = new Promise<void>((resolve) => (arrive = resolve));
  await page.route('**/slow.png', (route) => arrived.then(() => route.abort()));
  await page.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const image = new Image();
      image.src = '/slow.png';
      document.body.append(image);
    });
  });
  await page.goto('/googleOneTap', { waitUntil: 'commit' });
  await expect(button(page, 'button')).toHaveCount(1);
  await page.waitForTimeout(200);
  expect(await prompts(page)).toBe(0);
  arrive();
  await expect(oneTap(page)).toBeVisible();
  expect(await configs(page)).toHaveLength(1);
});

test('calls the latest callback of the page', async ({ page }) => {
  await page.goto('/googleOneTap');
  await expect(oneTap(page)).toBeVisible();
  await click(page, 'Same options');
  await page.evaluate(() => {
    const { configs } = (window as unknown as StandIn).fake;
    (configs.at(-1)!.native_callback as () => void)();
  });
  expect(await log(page)).toEqual(['new']);
  expect(await prompts(page)).toBe(1);
});

test('does not show One Tap while it is turned off', async ({ page }) => {
  await page.goto('/googleOneTap?disabled');
  await expect(button(page, 'button')).toHaveCount(1);
  await page.waitForTimeout(200);
  expect(await prompts(page)).toBe(0);
});

test('gives buttons with other addresses their own setup, and can still close One Tap', async ({ page }) => {
  await page.goto('/googleOneTap');
  await expect(oneTap(page)).toBeVisible();
  await click(page, 'More buttons');
  await expect(button(page, 'b')).toHaveCount(1);
  const all = await configs(page);
  for (const id of ['a', 'b']) {
    const client = Number(await button(page, id).getAttribute('data-client'));
    expect(all[client]).toMatchObject({ ux_mode: 'redirect', login_uri: `/${id}` });
  }
  await expect(oneTap(page)).toHaveCount(1);
  await click(page, 'Toggle One Tap');
  await expect(oneTap(page)).toHaveCount(0);
});

test('does not send the answer of a button to the server of another one', async ({ page }) => {
  await page.goto('/googleOneTap?more');
  await expect(button(page, 'b')).toHaveCount(1);
  const client = Number(await button(page, 'button').getAttribute('data-client'));
  expect((await configs(page))[client]).toEqual({ client_id: 'id', auto_select: true, use_fedcm_for_button: true });
  const other = Number(await button(page, 'a').getAttribute('data-client'));
  expect((await configs(page))[other]).toEqual({
    client_id: 'id',
    auto_select: true,
    ux_mode: 'redirect',
    login_uri: '/a'
  });
});

test('keeps the rest of the namespace of Google', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { google: { maps: 'maps' } }));
  await page.goto('/googleOneTap');
  await expect(button(page, 'button')).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { google: { maps: string } }).google.maps)).toBe('maps');
});

test('reports that the script is blocked and tries again', async ({ page }) => {
  await page.route(`${API}*`, (route) => route.abort(), { times: 1 });
  await page.goto('/googleLogin');
  await page.locator('#medium').scrollIntoViewIfNeeded();
  await expect.poll(() => log(page)).toContain('failed');
  await click(page, 'Toggle');
  await click(page, 'Toggle');
  await show(page);
  expect((await log(page)).at(-1)).toBe('loaded');
});

test('stops the automatic sign-in after a logout, also when Google has not loaded yet', async ({ page }) => {
  // Chrome signs visitors in itself, and does not know the cookie of Google. WebKit on Linux has no `credentials`.
  await page.addInitScript(() => {
    const preventSilentAccess = async () => void (document.cookie = 'browser=off');
    Object.defineProperty(navigator, 'credentials', { value: { preventSilentAccess } });
  });
  await page.goto('/googleLogin');
  await click(page, 'Log out');
  await expect(page.locator('output')).toHaveText('browser=off; g_state=off');

  await page.context().clearCookies();
  await page.goto('/googleOneTap');
  await expect(button(page, 'button')).toHaveCount(1);
  // Before the page has time to leave
  const cookie = await page.getByRole('button', { name: 'Log out' }).evaluate((element) => {
    (element as HTMLButtonElement).click();
    return document.cookie;
  });
  expect(cookie).toBe('browser=off; g_state=off');
});

test('stops the automatic sign-in before One Tap when Google was blocked at the logout', async ({ page }) => {
  let blocked = true;
  let requests = 0;
  await page.route(`${API}*`, (route) => {
    requests++;
    return blocked ? route.abort() : route.fallback();
  });
  await page.goto('/googleOneTap?disabled');
  await expect.poll(() => requests).toBeGreaterThan(0);
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Log out');
  await expect(scripts(page)).toHaveCount(0);

  blocked = false;
  await click(page, 'Toggle One Tap');
  await expect(oneTap(page)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as StandIn).fake.cookie)).toContain('g_state=off');
  await expectSettingsAtLogout(page);
});

test('stops the automatic sign-in before One Tap when both wait for Google', async ({ page }) => {
  let load = () => {};
  const loaded = new Promise<void>((resolve) => (load = resolve));
  await page.route(`${API}*`, async (route) => {
    await loaded;
    await route.fulfill({ contentType: 'text/javascript', body: api });
  });
  await page.goto('/googleOneTap?disabled', { waitUntil: 'commit' });
  await expect(scripts(page)).toHaveCount(1);
  await click(page, 'Log out');
  await click(page, 'Toggle One Tap');
  await page.waitForTimeout(200);
  load();
  await expect(oneTap(page)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as StandIn).fake.cookie)).toContain('g_state=off');
  await expectSettingsAtLogout(page);
});

const requests = (page: Page) =>
  page.evaluate(() => {
    const { fake } = window as unknown as StandIn;
    return { clients: fake.clients, requests: JSON.parse(JSON.stringify(fake.requests)) as Record<string, unknown>[] };
  });
const answer = (page: Page, name: 'Allow' | 'Deny' | 'Close') => page.locator('#google').getByText(name).click();
const askWith = async (page: Page, name: string) => {
  await page.getByRole('button', { name, exact: true }).click();
  await expect(page.locator('#google')).toBeVisible();
};

test('asks for access to the data of the visitor with one client', async ({ page }) => {
  await page.goto('/googleAccess');
  // Ahead of the click, because browsers open a window only shortly after one
  await expect(scripts(page)).toHaveCount(1);
  await askWith(page, 'Token');
  await answer(page, 'Allow');
  await askWith(page, 'Consent');
  await answer(page, 'Allow');
  const settings = { type: 'access_token', client_id: 'id', hint: 'visitor@example.com' };
  expect(await requests(page)).toEqual({
    clients: 1,
    requests: [
      { ...settings, scope: 'openid profile email calendar' },
      { ...settings, scope: 'drive', prompt: 'consent' }
    ]
  });
  expect(await log(page)).toEqual(['first access_token true true', 'first access_token false true']);
});

test('asks for a code for the server', async ({ page }) => {
  await page.goto('/googleAccess');
  await askWith(page, 'Code');
  await answer(page, 'Allow');
  await askWith(page, 'Redirect');
  expect((await requests(page)).requests).toEqual([
    { type: 'code', client_id: 'id', scope: 'calendar', state: 'here' },
    {
      type: 'code',
      client_id: 'id',
      scope: 'openid profile email',
      ux_mode: 'redirect',
      redirect_uri: 'https://example.com/code'
    }
  ]);
  expect(await log(page)).toEqual(['code']);
});

test('tells why there is no access', async ({ page }) => {
  await page.goto('/googleAccess');
  await askWith(page, 'Token');
  await answer(page, 'Deny');
  await askWith(page, 'Token');
  await answer(page, 'Close');
  await page.evaluate(() => ((window as unknown as StandIn).blocked = true));
  await click(page, 'Token');
  expect(await log(page)).toEqual(['first access_denied', 'first popup_closed', 'first popup_failed_to_open']);
});

test('uses the latest options, and does not report a window that a new request has taken over', async ({ page }) => {
  await page.goto('/googleAccess');
  await askWith(page, 'Token');
  await click(page, 'Other name');
  await click(page, 'Other scope');
  await click(page, 'Token');
  await answer(page, 'Allow');
  expect(await log(page)).toEqual(['second access_token false true']);
  const { clients, requests: all } = await requests(page);
  expect([clients, all.at(-1)!.scope]).toEqual([2, 'openid profile email drive']);
});

test('gives an answer to the handler of its click, also when the options have changed', async ({ page }) => {
  await page.goto('/googleAccess');
  await askWith(page, 'Either');
  await click(page, 'Other name');
  await answer(page, 'Allow');
  // Uses the same client
  await askWith(page, 'Either');
  await click(page, 'Other flow');
  await answer(page, 'Allow');
  await askWith(page, 'Either');
  await click(page, 'Other flow');
  await answer(page, 'Allow');
  expect(await log(page)).toEqual(['first: access_token', 'second: access_token', 'second: code']);
  expect((await requests(page)).clients).toBe(2);
});

/** Holds the script back until the returned function runs. */
const holdScript = async (page: Page) => {
  let load = () => {};
  const loaded = new Promise<void>((resolve) => (load = resolve));
  await page.route(
    `${API}*`,
    async (route) => {
      await loaded;
      await route.fulfill({ contentType: 'text/javascript', body: api });
    },
    { times: 1 }
  );
  return () => load();
};

for (const search of ['', '?throws']) {
  test(`asks as at the click when the script comes later${search && ', also when the page throws then'}`, async ({
    page
  }) => {
    const load = await holdScript(page);
    await page.goto(`/googleAccess${search}`);
    await click(page, 'Consent');
    await expect(scripts(page)).toHaveCount(1);
    load();
    await expect(page.locator('#google')).toBeVisible();
    expect((await requests(page)).requests).toMatchObject([{ prompt: 'consent', scope: 'drive' }]);
  });
}

test('opens the window of a click that came before the script, unless the component has gone', async ({ page }) => {
  let load = await holdScript(page);
  await page.goto('/googleAccess');
  await click(page, 'Token');
  await click(page, 'Other scope');
  await expect(scripts(page)).toHaveCount(1);
  load();
  await expect(page.locator('#google')).toBeVisible();
  expect((await requests(page)).requests[0]!.scope).toBe('openid profile email calendar');
  await answer(page, 'Allow');
  expect(await log(page)).toEqual(['first access_token true true']);

  load = await holdScript(page);
  await page.goto('/googleAccess');
  await click(page, 'Token');
  await expect(scripts(page)).toHaveCount(1);
  await click(page, 'Toggle');
  await expect(page.getByRole('button', { name: 'Token', exact: true })).toHaveCount(0);
  load();
  await page.waitForFunction(() => 'fake' in window);
  await page.waitForTimeout(100);
  await expect(page.locator('#google')).toHaveCount(0);
});

test('tells that the script is blocked, and tries again at the next click', async ({ page }) => {
  let blocked = true;
  await page.route(`${API}*`, (route) => (blocked ? route.abort() : route.fallback()));
  await page.goto('/googleAccess');
  await expect.poll(() => log(page)).toContain('failed');
  await click(page, 'Token');
  await expect.poll(() => log(page)).toContain('first unknown');
  blocked = false;
  await askWith(page, 'Token');
});
