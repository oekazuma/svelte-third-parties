import { createHash } from 'node:crypto';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

type Action = 'answer' | 'close' | 'expire' | 'expireChallenge' | 'fail' | 'open';

interface StandIn {
  hold: boolean;
  fake: Record<Action, (id: string) => void> & {
    widgets: Map<string, { options: Record<string, unknown>; data: unknown }>;
    early: number;
  };
}

const API = 'https://js.hcaptcha.com/1/api.js';

/** Behaves as the real one was measured to do with the public test key and on the demo page of hCaptcha. */
const api = `(() => {
  const widgets = new Map();
  let count = 0;
  let tokens = 0;
  let ready = false;
  const find = (id) => {
    if (!widgets.has(id)) throw new Error('Invalid hCaptcha id: ' + id);
    return widgets.get(id);
  };
  const set = (widget, response, key) => {
    clearTimeout(widget.timer);
    Object.assign(widget, { response, key });
    widget.container.querySelector('textarea').value = response;
  };
  const answer = (id) => {
    const widget = find(id);
    set(widget, 'token' + ++tokens, 'key' + tokens);
    const { response, key } = widget;
    widget.options.callback(response);
    settle(widget, 'resolve', { response, key });
  };
  // Ends the latest promise, also one that a call in the callback has made
  const settle = (widget, how, value) => {
    widget.promise?.[how](value);
    widget.promise = undefined;
  };
  const end = (code, event) => (id) => {
    const widget = find(id);
    widget.options[event](code);
    settle(widget, 'reject', code);
  };
  window.hcaptcha = {
    render(container, options) {
      if (!ready) fake.early++;
      if (!options.sitekey) return void console.error('[hCaptcha] sitekey | Is not a valid sitekey.');
      const id = 'widget' + count++;
      container.innerHTML = '<iframe title="' + id + '"></iframe><textarea name="h-captcha-response"></textarea>';
      widgets.set(id, { container, options, response: '', key: '' });
      return id;
    },
    // A promise that a later call, a reset or a removal leaves behind stays open
    execute(id, options) {
      const widget = find(id);
      widget.data = options?.rqdata ?? widget.data;
      if (!window.hold) widget.timer = setTimeout(answer, 50, id);
      if (options?.async) return new Promise((resolve, reject) => (widget.promise = { resolve, reject }));
    },
    close: (id) => fake.close(id),
    getResponse: (id) => find(id).response,
    getRespKey: (id) => find(id).key,
    setData: (id, data) => (find(id).data = data.rqdata),
    reset: (id) => {
      set(find(id), '', '');
      find(id).promise = undefined;
    },
    remove(id) {
      const widget = find(id);
      clearTimeout(widget.timer);
      widget.container.replaceChildren();
      widgets.delete(id);
    }
  };
  window.fake = {
    widgets,
    early: 0,
    answer,
    open: (id) => find(id).options['open-callback'](),
    close: end('challenge-closed', 'close-callback'),
    expireChallenge: end('challenge-expired', 'chalexpired-callback'),
    fail: end('network-error', 'error-callback'),
    expire: (id) => find(id).options['expired-callback']()
  };
  const onload = new URL(document.currentScript.src).searchParams.get('onload');
  setTimeout(() => {
    ready = true;
    window[onload]?.();
  }, 50);
})();`;

test.beforeEach(async ({ page }) => {
  await page.route(`${API}*`, (route) => route.fulfill({ contentType: 'text/javascript', body: api }));
});

/** Clicks without the pointer events that a visitor causes. */
const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).evaluate((button) => (button as HTMLButtonElement).click());

/** Calls a function of the stand-in, as the visitor or hCaptcha would. */
const fake = (page: Page, name: Action, id: string) =>
  page.evaluate(({ name, id }) => (window as unknown as StandIn).fake[name](id), { name, id });

/** Lets a call wait until the test is ready for its answer, as when hCaptcha shows a challenge. */
const hold = (page: Page, held: boolean) =>
  page.evaluate((held) => void ((window as unknown as StandIn).hold = held), held);

const widget = (page: Page, id: string) =>
  page.evaluate((id) => {
    const { options, data } = (window as unknown as StandIn).fake.widgets.get(id)!;
    return { options, data };
  }, id);

const log = async (page: Page) => ((await page.locator('output').textContent()) ?? '').split(', ').filter(Boolean);
const last = async (page: Page) => (await log(page)).at(-1);
const scripts = (page: Page) => page.locator(`script[src^="${API}"]`);
const frame = (page: Page) => page.locator('#captcha iframe');
const idOf = async (page: Page) => (await frame(page).getAttribute('title'))!;
const show = async (page: Page) => {
  await page.locator('#captcha').scrollIntoViewIfNeeded();
  await expect(frame(page)).toHaveCount(1);
};

test('keeps room for the checkbox and loads it near the viewport', async ({ page }) => {
  await page.goto('/hcaptcha');
  const sizes = () =>
    page.evaluate(() =>
      ['captcha', 'compact'].map((id) => {
        const { minWidth, height } = getComputedStyle(document.getElementById(id)!);
        return [minWidth, height];
      })
    );
  expect(await sizes()).toEqual([
    ['302px', '76px'],
    ['158px', '138px']
  ]);
  await expect(page.locator('#captcha')).toHaveClass(/(^| )mine( |$)/);
  // daisyUI draws a box around everything with this class
  await expect(page.locator('#captcha')).not.toHaveClass(/(^| )checkbox( |$)/);
  await expect(scripts(page)).toHaveCount(0);

  await show(page);
  await expect(page.locator('#compact iframe')).toHaveCount(1);
  await expect(scripts(page)).toHaveCount(1);
  const script = await scripts(page).evaluate(({ src, nonce }: HTMLScriptElement) => ({ src, nonce }));
  expect(script.nonce).toBe('abc');
  expect(Object.fromEntries(new URL(script.src).searchParams)).toEqual({
    render: 'explicit',
    onload: expect.any(String),
    recaptchacompat: 'off'
  });
  expect((await widget(page, await idOf(page))).options).toEqual(
    expect.objectContaining({ sitekey: 'key', theme: 'light', hl: 'ja', tabindex: 3, size: 'normal' })
  );
  expect(await page.evaluate(() => (window as unknown as StandIn).fake.early)).toBe(0);
  expect(await log(page)).toEqual(['load', 'ready']);
});

test('can take the place of reCAPTCHA', async ({ page }) => {
  await page.goto('/hcaptcha?compat');
  await show(page);
  await expect(scripts(page)).not.toHaveAttribute('src', /recaptchacompat/);
});

test('passes the token on, also to the form, and tells what happens', async ({ page }) => {
  await page.goto('/hcaptcha');
  await click(page, 'Read value');
  await click(page, 'Reset');
  await show(page);
  const id = await idOf(page);
  await fake(page, 'open', id);
  await fake(page, 'close', id);
  await fake(page, 'expireChallenge', id);
  await fake(page, 'answer', id);
  await click(page, 'Read form');
  await click(page, 'Read value');
  await fake(page, 'expire', id);
  await click(page, 'Read value');
  await fake(page, 'answer', id);
  await fake(page, 'fail', id);
  await click(page, 'Read value');
  await fake(page, 'answer', id);
  await click(page, 'Reset');
  await click(page, 'Read value');
  await expect
    .poll(() => log(page))
    .toEqual([
      'value   false',
      'load',
      'ready',
      'open',
      'close',
      'chalexpired',
      'verify token1 key1',
      'form token1',
      'value token1 key1 true',
      'expire',
      'value   true',
      'verify token2 key2',
      'error network-error',
      'value   true',
      'verify token3 key3',
      'value   true'
    ]);
});

test('draws a new checkbox only when its look changes, and survives a missing key', async ({ page }) => {
  await page.goto('/hcaptcha');
  await show(page);
  const before = await idOf(page);
  await fake(page, 'answer', before);
  await click(page, 'Same look');
  await click(page, 'Dark');
  await expect.poll(() => idOf(page)).not.toBe(before);
  await expect(frame(page)).toHaveCount(1);
  expect((await widget(page, await idOf(page))).options.theme).toBe('dark');
  await expect.poll(() => log(page)).toEqual(['load', 'ready', 'verify token1 key1', 'expire', 'ready']);

  await click(page, 'Toggle key');
  await expect(frame(page)).toHaveCount(0);
  await expect.poll(() => last(page)).toBe('error invalid-configuration');
  await click(page, 'Read value');
  await expect.poll(() => last(page)).toBe('value   false');
  await click(page, 'Toggle key');
  await expect(frame(page)).toHaveCount(1);
  await expect.poll(() => last(page)).toBe('ready');
});

test('uses the script that the page already has', async ({ page }) => {
  await page.route('**/hcaptcha', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()).replace('<head>', `<head><script src="${API}" async></script>`)
    });
  });
  await page.goto('/hcaptcha');
  await show(page);
  await expect(scripts(page)).toHaveCount(1);
  await expect(scripts(page)).toHaveAttribute('src', API);
});

test('does not wait for the rest of the page when hCaptcha is there', async ({ page }) => {
  await page.route('**/slow.png', () => {});
  await page.route('**/hcaptcha', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text())
        .replace('<head>', `<head><script src="${API}"></script>`)
        .replace('</body>', '<img src="/slow.png" alt="" /></body>')
    });
  });
  await page.goto('/hcaptcha', { waitUntil: 'commit' });
  await show(page);
  expect(await page.evaluate(() => document.readyState)).not.toBe('complete');
});

for (const [name, answer] of [
  ['waits for a script that the page adds late', 'fulfill'],
  ['loads its own script when that of the page fails', 'abort']
] as const) {
  test(name, async ({ page }) => {
    // The same URL as that of the component, because the library must not take it for a script that has loaded
    const late = `${API}?render=explicit&onload=svelteThirdPartiesHCaptcha&recaptchacompat=off`;
    let respond = () => {};
    const held = new Promise<void>((resolve) => (respond = resolve));
    await page.route(
      late,
      async (route) => {
        await held;
        if (answer === 'abort') await route.abort();
        else await route.fulfill({ contentType: 'text/javascript', body: api });
      },
      { times: 1 }
    );
    await page.goto('/hcaptcha');
    if (answer === 'abort') {
      await page.route(`${API}?first`, (route) => route.abort());
      await page.evaluate(
        (src) => void document.head.append(Object.assign(document.createElement('script'), { src })),
        `${API}?first`
      );
    }
    await page.evaluate((src) => {
      document.head.append(Object.assign(document.createElement('script'), { src }));
    }, late);
    await page.locator('#captcha').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await expect(frame(page)).toHaveCount(0);
    respond();
    await expect(frame(page)).toHaveCount(1);
    await expect(scripts(page)).toHaveCount(1);
  });
}

test('gives a new token each time, and loads at once when the page needs one', async ({ page }) => {
  await page.goto('/hcaptchaInvisible');
  await page.waitForTimeout(200);
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Set data');
  await click(page, 'Execute');
  await expect.poll(() => log(page)).toEqual(['verify token1']);
  expect((await widget(page, 'widget0')).data).toBe('early');
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['verify token1', 'verify token2', 'first token2 key2']);
  expect((await widget(page, 'widget0')).data).toBe('first');
  await expect(scripts(page)).toHaveCount(1);
});

test('does not run an effect of the page again', async ({ page }) => {
  await page.goto('/hcaptchaInvisible?effect');
  await expect.poll(() => log(page)).toEqual(['verify token1', 'effect token1 key1']);
  await page.waitForTimeout(200);
  expect(await log(page)).toHaveLength(2);
});

test('waits for the visitor when it has a trigger', async ({ page }) => {
  await page.goto('/hcaptchaInvisible');
  await expect(scripts(page)).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(page.locator('iframe[title="widget0"]')).toHaveCount(1);
  expect(await log(page)).toEqual([]);
});

test('ends every call that can get no answer any more', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/hcaptchaInvisible');
  await click(page, 'Send twice');
  await expect
    .poll(() => log(page))
    .toEqual(['first failed: Error: hcaptcha-execute-replaced', 'verify token1', 'second token1 key1']);

  await hold(page, true);
  for (const [button, message] of [
    ['Reset', 'Error: hcaptcha-reset'],
    ['Close', 'Error: hcaptcha-closed'],
    ['Toggle key', 'Error: hcaptcha-removed']
  ]) {
    await click(page, 'Send');
    await click(page, button);
    await expect
      .poll(async () => (await log(page)).filter((entry) => !entry.startsWith('error')).at(-1))
      .toBe(`first failed: ${message}`);
  }
  await click(page, 'Toggle key');
  await expect(page.locator('iframe')).toHaveCount(1);
  await click(page, 'Send');
  await click(page, 'Toggle');
  await expect.poll(() => last(page)).toBe('first failed: Error: hcaptcha-removed');
  await expect(page.locator('iframe')).toHaveCount(0);

  await hold(page, false);
  await click(page, 'Toggle');
  await click(page, 'Remove and send');
  await expect.poll(() => last(page)).toBe('late failed: Error: hcaptcha-removed');
  await click(page, 'Toggle');
  await click(page, 'Send');
  await expect.poll(() => last(page)).toMatch(/^first token/);
  await expect(scripts(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('does not end a call that starts right after another one has been closed', async ({ page }) => {
  await page.goto('/hcaptchaInvisible');
  await page.keyboard.press('Tab');
  await expect(page.locator('iframe')).toHaveCount(1);
  await hold(page, true);
  await click(page, 'Send');
  await hold(page, false);
  await click(page, 'Close and send');
  await expect
    .poll(() => log(page))
    .toEqual(['first failed: Error: hcaptcha-closed', 'verify token1', 'second token1 key1']);
});

/** Lets hCaptcha report something in the same moment in which the visitor starts a call. */
const during = (page: Page, order: ('fail' | 'expire' | 'Send' | 'Execute')[]) =>
  page.evaluate((order) => {
    const scope = window as unknown as StandIn;
    scope.hold = false;
    for (const step of order) {
      if (step === 'fail' || step === 'expire') scope.fake[step]('widget0');
      else [...document.querySelectorAll('button')].find((button) => button.textContent === step)!.click();
    }
  }, order);

test('does not clear a call that starts right after an error', async ({ page }) => {
  await page.goto('/hcaptchaInvisible');
  await page.keyboard.press('Tab');
  await expect(page.locator('iframe')).toHaveCount(1);
  await hold(page, true);
  await click(page, 'Send');
  await during(page, ['fail', 'Send']);
  await expect
    .poll(() => log(page))
    .toEqual(['first failed: Error: hcaptcha-execute-replaced', 'verify token1', 'first token1 key1']);

  await hold(page, true);
  await click(page, 'Execute');
  await during(page, ['fail', 'Execute']);
  await expect.poll(() => last(page)).toBe('verify token2');
});

test('does not clear a call when the former token expires', async ({ page }) => {
  await page.goto('/hcaptchaInvisible');
  await click(page, 'Send');
  await expect.poll(() => last(page)).toBe('first token1 key1');
  await during(page, ['Send', 'expire']);
  await expect.poll(() => last(page)).toBe('first token2 key2');
});

test('fails without a key, and works once there is one', async ({ page }) => {
  await page.goto('/hcaptchaInvisible');
  await click(page, 'Toggle key');
  for (const count of [1, 2]) {
    await click(page, 'Send');
    await expect
      .poll(() => log(page))
      .toEqual(Array(count).fill(['error invalid-configuration', 'first failed: Error: invalid-configuration']).flat());
  }
  await click(page, 'Toggle key');
  await click(page, 'Send');
  await expect.poll(() => last(page)).toBe('first token1 key1');
});

test('reports that the script is blocked and tries again, also from the callback', async ({ page }) => {
  await page.route(`${API}*`, (route) => route.abort(), { times: 2 });
  await page.goto('/hcaptchaInvisible');
  await click(page, 'Send');
  await expect
    .poll(async () => (await log(page)).toSorted())
    .toEqual(['error script-error', 'first failed: Error: script-error']);
  await click(page, 'Send again from the callback');
  await expect.poll(() => last(page)).toBe('again token1 key1');
  await expect(scripts(page)).toHaveCount(1);
});

test('loads nothing in place of a script that the page has pinned', async ({ page }) => {
  let release = () => {};
  const sent = new Promise<void>((resolve) => (release = resolve));
  await page.route(`${API}?pinned`, async (route) => {
    await sent;
    await route.abort();
  });
  await page.goto('/hcaptchaInvisible');
  await page.evaluate(
    (src) =>
      document.head.append(Object.assign(document.createElement('script'), { src, integrity: 'sha384-something' })),
    `${API}?pinned`
  );
  await click(page, 'Send');
  release();
  await expect
    .poll(async () => (await log(page)).toSorted())
    .toEqual(['error script-error', 'first failed: Error: script-error']);
  await expect(scripts(page)).toHaveCount(1);
});

test('waits for a pinned script that is slow', async ({ page }) => {
  await page.route(`${API}?pinned`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3500));
    await route.fulfill({
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
      body: api
    });
  });
  await page.goto('/hcaptchaInvisible');
  await page.evaluate(
    ([src, integrity]) =>
      document.head.append(
        Object.assign(document.createElement('script'), { src, integrity, crossOrigin: 'anonymous' })
      ),
    [`${API}?pinned`, `sha384-${createHash('sha384').update(api).digest('base64')}`]
  );
  await click(page, 'Send');
  await expect.poll(() => last(page), { timeout: 10_000 }).toBe('first token1 key1');
  expect(await log(page)).toEqual(['verify token1', 'first token1 key1']);
  await expect(scripts(page)).toHaveCount(1);
});

test('loads the script again when it has loaded but did not work', async ({ page }) => {
  await page.route(`${API}*`, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }), { times: 1 });
  await page.goto('/hcaptchaInvisible');
  await click(page, 'Send');
  await expect
    .poll(async () => (await log(page)).toSorted())
    .toEqual(['error script-error', 'first failed: Error: script-error']);
  await expect(scripts(page)).toHaveCount(0);
  await click(page, 'Send');
  await expect.poll(() => last(page)).toBe('first token1 key1');
});

test('answers a call that starts in a handler with a token of its own', async ({ page }) => {
  await page.goto('/hcaptchaInvisible');
  await click(page, 'Send again from the callback');
  await expect
    .poll(() => log(page))
    .toEqual(['verify token1', 'first token1 key1', 'verify token2', 'again token2 key2']);

  await hold(page, true);
  for (const [index, [action, code]] of (
    [
      ['fail', 'network-error'],
      ['close', 'challenge-closed'],
      ['expireChallenge', 'challenge-expired']
    ] as const
  ).entries()) {
    const before = (await log(page)).length;
    await click(page, 'Send again from the callback');
    await fake(page, action, 'widget0');
    await expect.poll(async () => (await log(page)).slice(before)).toContain(`first failed: ${code}`);
    await fake(page, 'answer', 'widget0');
    await expect.poll(() => last(page)).toBe(`again token${index + 3} key${index + 3}`);
  }
});

test('gives the token to a component inside of the provider', async ({ page }) => {
  await page.goto('/hcaptchaProvider');
  await expect(page.locator('p')).toHaveText('key | true | null | null');
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['verify token1', 'answer token1']);
  await expect(page.locator('p')).toHaveText('key | true | token1 | null');
  expect((await widget(page, 'widget0')).data).toBe('data');
  await click(page, 'Send with data');
  await expect.poll(() => last(page)).toBe('answer token2');
  expect((await widget(page, 'widget0')).data).toBe('own');
  await click(page, 'Reset');
  await expect(page.locator('p')).toHaveText('key | true | null | null');
  await click(page, 'Send');
  await expect.poll(() => last(page)).toBe('answer token3');
  await fake(page, 'expire', 'widget0');
  await expect(page.locator('p')).toHaveText('key | true | null | null');
});

test('gives the token to a component that asks for it as soon as it appears', async ({ page }) => {
  await page.goto('/hcaptchaProvider?atOnce');
  await expect.poll(() => log(page)).toEqual(['verify token1', 'answer token1']);
});

test('does not report a call of the provider that another one has replaced', async ({ page }) => {
  await page.goto('/hcaptchaProvider');
  await expect(page.locator('p')).toHaveText('key | true | null | null');
  await click(page, 'Send twice');
  await expect.poll(() => log(page)).toEqual(['answer undefined', 'verify token1', 'answer token1']);
});

test('tells when the widget of the provider is gone', async ({ page }) => {
  await page.goto('/hcaptchaProvider');
  await expect(page.locator('p')).toHaveText('key | true | null | null');
  await click(page, 'Toggle key');
  await expect(page.locator('p')).toHaveText('| false | null | invalid-configuration');
  await click(page, 'Toggle key');
  await expect(page.locator('p')).toHaveText('key | true | null | invalid-configuration');
});

test('reports a failure of the provider once, and waits for the script', async ({ page }) => {
  await page.goto('/hcaptchaProvider?trigger');
  await expect(page.locator('p')).toHaveText('key | false | null | null');
  await click(page, 'Send');
  await expect.poll(() => log(page)).toEqual(['verify token1', 'answer token1']);

  await hold(page, true);
  for (const [action, code] of [
    ['fail', 'network-error'],
    ['close', 'challenge-closed']
  ] as const) {
    const before = (await log(page)).length;
    await click(page, 'Send');
    await fake(page, action, 'widget0');
    await expect.poll(async () => (await log(page)).slice(before)).toEqual([`error ${code}`, 'answer undefined']);
    await expect(page.locator('p')).toHaveText(`key | true | null | ${code}`);
  }
  await hold(page, false);
  await click(page, 'Send');
  await expect(page.locator('p')).toHaveText('key | true | token2 | null');
});
