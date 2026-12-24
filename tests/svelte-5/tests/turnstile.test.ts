import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

type Event = 'expired' | 'error' | 'timeout' | 'before-interactive' | 'after-interactive' | 'unsupported';

interface StandIn {
  hold: boolean;
  fake: {
    widgets: Map<string, { options: Record<string, unknown>; checks: number }>;
    answer: (id: string) => void;
    fire: (id: string, event: Event, value?: string) => unknown;
  };
}

const API = 'https://challenges.cloudflare.com/turnstile/v0/api.js';

/** Behaves as the real one was measured to do with the public test keys of Cloudflare. */
const api = `(() => {
  const widgets = new Map();
  let count = 0;
  let tokens = 0;
  const find = (id) => {
    if (!widgets.has(id)) throw new Error('[Cloudflare Turnstile] Could not find widget for provided container.');
    return widgets.get(id);
  };
  const answer = (id) => {
    const widget = find(id);
    widget.expired = false;
    widget.input.value = 'token' + ++tokens;
    widget.options.callback(widget.input.value, false);
  };
  const start = (id) => {
    find(id).checks++;
    if (!window.hold) find(id).timer = setTimeout(answer, 50, id);
  };
  window.turnstile = {
    render(container, options) {
      if (!options.sitekey) throw new Error('[Cloudflare Turnstile] Invalid input for parameter "sitekey", got "".');
      const id = 'widget' + count++;
      const input = Object.assign(document.createElement('input'), {
        type: 'hidden',
        name: options['response-field-name'] ?? 'cf-turnstile-response'
      });
      const box = document.createElement('div');
      box.dataset.widget = id;
      box.append(input);
      container.append(box);
      widgets.set(id, { options, box, input, expired: false, checks: 0 });
      if (options.execution !== 'execute') start(id);
      return id;
    },
    execute(id) {
      const widget = find(id);
      // The real one logs a warning, and gives the former token when there is one
      if (widget.executed) return widget.input.value && widget.options.callback(widget.input.value, false);
      widget.executed = true;
      start(id);
    },
    getResponse: (id) => find(id).input.value || undefined,
    isExpired: (id) => find(id).expired,
    reset(id) {
      const widget = find(id);
      clearTimeout(widget.timer);
      Object.assign(widget, { executed: false, expired: false });
      widget.input.value = '';
      if (widget.options.execution !== 'execute') start(id);
    },
    remove(id) {
      if (!widgets.has(id)) return;
      clearTimeout(widgets.get(id).timer);
      widgets.get(id).box.remove();
      widgets.delete(id);
    }
  };
  window.fake = {
    widgets,
    answer,
    fire(id, event, value) {
      const widget = find(id);
      if (event === 'expired') Object.assign(widget, { expired: true, executed: false });
      return widget.options[event + '-callback'](value);
    }
  };
})();`;

test.beforeEach(async ({ page }) => {
  await page.route(`${API}*`, (route) => route.fulfill({ contentType: 'text/javascript', body: api }));
});

/** Clicks without the pointer events that a visitor causes. */
const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).evaluate((button) => (button as HTMLButtonElement).click());
const answer = (page: Page, id: string) => page.evaluate((id) => (window as unknown as StandIn).fake.answer(id), id);
const fire = (page: Page, id: string, event: Event, value?: string) =>
  page.evaluate(({ id, event, value }) => (window as unknown as StandIn).fake.fire(id, event, value), {
    id,
    event,
    value
  });
/** Lets a widget wait until the test is ready for its answer. */
const hold = (page: Page) => page.addInitScript(() => void ((window as unknown as StandIn).hold = true));
const optionsOf = (page: Page, id: string) =>
  page.evaluate((id) => JSON.parse(JSON.stringify((window as unknown as StandIn).fake.widgets.get(id)!.options)), id);

const log = async (page: Page) => ((await page.locator('output').textContent()) ?? '').split(' | ').filter(Boolean);
const scripts = (page: Page) => page.locator('script[src*="/turnstile/v0/"]');
const widget = (page: Page) => page.locator('#captcha [data-widget]');
const idOf = async (page: Page) => (await widget(page).getAttribute('data-widget'))!;
const show = async (page: Page) => {
  await page.locator('#captcha').scrollIntoViewIfNeeded();
  await expect(widget(page)).toHaveCount(1);
};

test('keeps room for the widget and loads it near the viewport', async ({ page }) => {
  await page.goto('/turnstile');
  const sizes = await page.evaluate(() =>
    ['captcha', 'compact'].map((id) => {
      const { minWidth, height } = getComputedStyle(document.getElementById(id)!);
      return [minWidth, height];
    })
  );
  expect(sizes).toEqual([
    ['300px', '65px'],
    ['150px', '140px']
  ]);
  await expect(page.locator('#captcha')).toHaveClass(/(^| )mine( |$)/);
  await expect(scripts(page)).toHaveCount(0);

  await show(page);
  await expect(page.locator('#compact [data-widget]')).toHaveCount(1);
  await expect(scripts(page)).toHaveCount(1);
  const script = await scripts(page).evaluate(({ src, nonce }: HTMLScriptElement) => ({ src, nonce }));
  expect(script).toEqual({ src: `${API}?render=explicit`, nonce: 'abc' });
  expect(await optionsOf(page, await idOf(page))).toEqual({
    sitekey: 'key',
    theme: 'light',
    tabindex: 3,
    cData: 'data',
    'response-field-name': 'token',
    'retry-interval': 9000
  });
});

test('passes the token on, also to the form, and tells what happens', async ({ page }) => {
  await hold(page);
  await page.goto('/turnstile');
  await click(page, 'Read value');
  await click(page, 'Reset');
  await show(page);
  const id = await idOf(page);
  await fire(page, id, 'before-interactive');
  await fire(page, id, 'after-interactive');
  await answer(page, id);
  await click(page, 'Read form');
  await click(page, 'Read value');
  await fire(page, id, 'expired');
  await click(page, 'Read value');
  await fire(page, id, 'timeout');
  await fire(page, id, 'unsupported');
  expect(await fire(page, id, 'error', '600010')).toBe(true);
  await click(page, 'Reset');
  await click(page, 'Read value');
  await expect
    .poll(() => log(page))
    .toEqual([
      'value undefined false',
      'drawn',
      'before',
      'after',
      'success token1 false',
      'form token1',
      'value token1 false',
      'expire',
      'value token1 true',
      'timeout',
      'unsupported',
      'error 600010',
      'value undefined false'
    ]);
});

test('draws a new widget only when an option changes, and survives a missing key', async ({ page }) => {
  await hold(page);
  await page.goto('/turnstile');
  await show(page);
  const before = await idOf(page);
  await answer(page, before);
  await click(page, 'Same look');
  await click(page, 'Dark');
  await expect.poll(() => idOf(page)).not.toBe(before);
  expect((await optionsOf(page, await idOf(page))).theme).toBe('dark');
  await expect.poll(() => log(page)).toEqual(['drawn', 'success token1 false', 'expire', 'drawn']);

  await click(page, 'Toggle key');
  await expect(widget(page)).toHaveCount(0);
  await expect(page.locator('output')).toContainText('error [Cloudflare Turnstile] Invalid input');
  await click(page, 'Toggle key');
  await expect(widget(page)).toHaveCount(1);

  await click(page, 'Remove by ID');
  await click(page, 'Toggle');
  await expect(page.locator('#captcha')).toHaveCount(0);
});

test('draws the widget again after client-side navigations', async ({ page }) => {
  await page.goto('/turnstile');
  await show(page);
  await click(page, 'Toggle');
  await expect(widget(page)).toHaveCount(0);
  await click(page, 'Toggle');
  await expect(widget(page)).toHaveCount(1);
  await page.getByRole('link', { name: 'Execute' }).click();
  await page.getByRole('link', { name: 'Checkbox' }).click();
  await expect(page.locator('#compact')).toBeAttached();
  await show(page);
  await expect(scripts(page)).toHaveCount(1);
});

test('gives a new token for each call', async ({ page }) => {
  await page.goto('/turnstileExecute');
  await expect(widget(page)).toHaveCount(1);
  await expect(page.locator('#captcha')).toHaveCSS('height', '0px');
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['success token1', 'answer token1']);
  await click(page, 'Wait');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('answer token1');
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).slice(3)).toEqual(['success token2', 'answer token2']);
});

test('waits for the visitor when it has a trigger, and loads at once when the page needs a token', async ({ page }) => {
  await page.goto('/turnstileExecute?trigger');
  await page.waitForTimeout(200);
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['success token1', 'answer token1']);

  await page.goto('/turnstileExecute?trigger');
  await page.keyboard.press('Tab');
  await expect(widget(page)).toHaveCount(1);
  expect(await log(page)).toEqual([]);
});

test('ends a call that gets no answer, and goes on with it in a new widget', async ({ page }) => {
  await hold(page);
  await page.goto('/turnstileExecute');
  await click(page, 'Send in a hurry');
  await expect.poll(() => log(page)).toEqual(['Error: turnstile-timeout']);

  await click(page, 'Send');
  const before = await idOf(page);
  await page.evaluate(() => void ((window as unknown as StandIn).hold = false));
  await click(page, 'Dark');
  await expect.poll(() => log(page)).toEqual(['Error: turnstile-timeout', 'success token1', 'answer token1']);
  expect(await idOf(page)).not.toBe(before);

  await page.evaluate(() => void ((window as unknown as StandIn).hold = true));
  await click(page, 'Send');
  await click(page, 'Toggle');
  await expect.poll(async () => (await log(page)).at(-1)).toBe('Error: turnstile-removed');
});

test('waits for the next try of Cloudflare after an error, when there is one', async ({ page }) => {
  await hold(page);
  for (const [query, expected] of [
    ['', ['error 600010', 'success token1', 'answer token1']],
    ['?never', ['error 600010', 'Error: 600010', 'success token1']]
  ] as const) {
    await page.goto(`/turnstileExecute${query}`);
    await expect(widget(page)).toHaveCount(1);
    await click(page, 'Send');
    await fire(page, 'widget0', 'error', '600010');
    await answer(page, 'widget0');
    await expect.poll(() => log(page)).toEqual(expected);
  }
});

test('gives each token to one call only', async ({ page }) => {
  await page.goto('/turnstileExecute');
  await expect(widget(page)).toHaveCount(1);
  await click(page, 'Send twice');
  await expect.poll(() => log(page)).toEqual(['Error: turnstile-replaced', 'success token1', 'answer token1']);

  await page.goto('/turnstileExecute?trigger');
  await click(page, 'Send twice');
  await expect.poll(() => log(page)).toEqual(['Error: turnstile-replaced', 'success token1', 'answer token1']);
});

test('starts one check for a call as soon as the widget is there', async ({ page }) => {
  await page.goto('/turnstileExecute?atOnce');
  await expect.poll(() => log(page)).toEqual(['success token1', 'answer token1']);
  expect(await page.evaluate(() => (window as unknown as StandIn).fake.widgets.get('widget0')!.checks)).toBe(1);
});

test('ends a call that the page takes back', async ({ page }) => {
  await hold(page);
  await page.goto('/turnstileExecute');
  await expect(widget(page)).toHaveCount(1);
  await click(page, 'Send');
  await click(page, 'Reset');
  await expect.poll(() => log(page)).toEqual(['Error: turnstile-reset']);

  await page.evaluate(() => void ((window as unknown as StandIn).hold = false));
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).slice(1)).toEqual(['success token1', 'answer token1']);
});

test('starts no check that nobody has asked for', async ({ page }) => {
  await hold(page);
  await page.goto('/turnstileExecute');
  await click(page, 'Send');
  await answer(page, 'widget0');
  await page.evaluate(() => {
    const { widgets, fire } = (window as unknown as StandIn).fake;
    (widgets.get('widget0') as unknown as { input: HTMLInputElement }).input.value = '';
    fire('widget0', 'expired');
    (window as unknown as StandIn).hold = false;
  });
  await click(page, 'Dark');
  await expect(widget(page)).toHaveAttribute('data-widget', 'widget1');
  await page.waitForTimeout(300);
  expect(await log(page)).toEqual(['success token1', 'answer token1']);
});

test('tells each call that the key is missing', async ({ page }) => {
  await page.goto('/turnstileExecute?noKey');
  const refused = /^\[Cloudflare Turnstile\] Invalid input/;
  await expect.poll(() => log(page)).toHaveLength(1);
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).length).toBe(3);
  const [first, second, answer] = await log(page);
  expect(first.replace('error ', '')).toMatch(refused);
  expect(second).toBe(first);
  expect(answer.replace('Error: ', '')).toMatch(refused);
});

test('does not run an effect of the page again', async ({ page }) => {
  await page.goto('/turnstileExecute?effect');
  await expect.poll(() => log(page)).toEqual(['success token1', 'answer token1']);
  await click(page, 'Dark');
  await expect(widget(page)).toHaveAttribute('data-widget', 'widget1');
  await page.waitForTimeout(300);
  expect(await log(page)).toEqual(['success token1', 'answer token1']);
});

test('reports that the script is blocked and tries again', async ({ page }) => {
  await page.route(`${API}*`, (route) => route.abort(), { times: 1 });
  await page.goto('/turnstileExecute?trigger');
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['error script-error', 'Error: script-error']);
  await click(page, 'Send');
  await expect.poll(async () => (await log(page)).slice(2)).toEqual(['success token1', 'answer token1']);
  await expect(scripts(page)).toHaveCount(1);
});

for (const [name, response] of [
  ['uses a script that the page adds late', 'fulfill'],
  ['loads its own script when that of the page fails', 'abort']
] as const) {
  test(name, async ({ page }) => {
    // The same URL as that of the component, because the library must not take it for a script that has loaded
    const late = `${API}?render=explicit`;
    let respond = () => {};
    const held = new Promise<void>((resolve) => (respond = resolve));
    await page.route(
      late,
      async (route) => {
        await held;
        if (response === 'abort') await route.abort();
        else await route.fulfill({ contentType: 'text/javascript', body: api });
      },
      { times: 1 }
    );
    await page.goto('/turnstile');
    await page.evaluate((src) => {
      document.head.append(Object.assign(document.createElement('script'), { src }));
    }, late);
    await page.locator('#captcha').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await expect(scripts(page)).toHaveCount(1);
    respond();
    await expect(widget(page)).toHaveCount(1);
    await expect(scripts(page)).toHaveCount(1);
  });
}
