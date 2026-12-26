import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Stands in for the form. A test makes it say something with `say`. Like the real one it takes the focus when it is not a
 * widget, unless its address says otherwise. Safari does not let it.
 */
test.beforeEach(({ page }) =>
  page.route(/^https:\/\/form\.typeform\.com\/to\//, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>Form</title><input aria-label="Answer"><script>
        const params = new URLSearchParams(location.search);
        const root = document.documentElement.dataset;
        root.received = '';
        window.say = (type, data) =>
          parent.postMessage({ type, formId: location.pathname.slice(4), ...data, embedId: params.get('typeform-embed-id') }, '*');
        addEventListener('message', ({ data }) => {
          root.received += JSON.stringify(data);
          if (data === 'embed-focus') document.querySelector('input').focus();
        });
        addEventListener('keydown', ({ key }) => {
          if (key === 'Escape' && params.get('typeform-embed').startsWith('popup')) say('form-close');
        });
        say('form-theme', { theme: { backgroundColor: 'rgba(10, 20, 30, 0.5)', color: 'rgb(1, 2, 3)' } });
        addEventListener('load', () => setTimeout(() => {
          root.ready = '';
          if (params.get('typeform-embed') !== 'embed-widget' && params.get('disable-auto-focus') !== 'true')
            document.querySelector('input').focus();
          say('form-ready', { isClosed: false });
        }, 50));
      </script>`
    })
  )
);

const form = (page: Page, id = 'abc') => page.frameLocator(`iframe[src*="/to/${id}?"]`).locator('html');
const ready = (page: Page, id?: string) => expect(form(page, id)).toHaveAttribute('data-ready');
const say = (page: Page, type: string, data = {}, id?: string) =>
  form(page, id).evaluate(
    (_, [type, data]) => (window as unknown as { say(...message: unknown[]): void }).say(type, data),
    [type, data] as const
  );
const log = (page: Page) => page.locator('output');
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const survey = (page: Page) => page.locator('.survey');
const popup = (page: Page) => page.getByRole('dialog');
/** Position and size of an element. */
const box = (element: Locator) =>
  element.evaluate((node: HTMLElement) => [node.offsetLeft, node.offsetTop, node.offsetWidth, node.offsetHeight]);
const height = (page: Page) => survey(page).evaluate((element) => element.getBoundingClientRect().height);

/** Counts how often the form is loaded. */
function loads(page: Page, id = 'abc') {
  const urls: string[] = [];
  page.on('request', (request) => request.url().includes(`/to/${id}`) && urls.push(request.url()));
  return urls;
}

test.describe('Widget', () => {
  test('the server renders the space of the form', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/typeform');
    await expect(survey(page)).toHaveCSS('height', '400px');
    await expect(page.locator('iframe')).toHaveCount(0);
    await context.close();
  });

  test('shows the form without a script, once, and hidden fields stay out of the request', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    const urls = loads(page);
    await page.goto('/typeform');
    await ready(page);
    await expect(log(page)).toHaveText('ready {"formId":"abc","isClosed":false}');

    const iframe = page.getByTitle('Survey');
    const url = new URL((await iframe.getAttribute('src'))!);
    expect(url.hash).toBe('#name=Ada');
    expect(url.searchParams.get('typeform-embed')).toBe('embed-widget');
    expect(url.searchParams.get('typeform-embed-no-heading')).toBe('true');
    expect(url.searchParams.has('typeform-embed-handle-ending-button-click')).toBe(false);
    expect(url.searchParams.has('force-touch')).toBe(false);
    await expect(iframe).toHaveAttribute('allow', 'microphone; camera');
    expect(urls).toHaveLength(1);
    expect(requests.filter((url) => !/localhost|form\.typeform\.com/.test(url))).toEqual([]);
  });

  test('loads a form far below only when the visitor comes near, unless the page asks for it', async ({ page }) => {
    const later = loads(page, 'later');
    await page.goto('/typeform');
    await ready(page, 'now');
    expect(later).toEqual([]);
    const now = page.locator('iframe[src*="/to/now?"]');
    expect((await box(now)).slice(2)).toEqual([300, 200]);

    await now.scrollIntoViewIfNeeded();
    await ready(page, 'later');
  });

  test('loads again for another value only, not for new objects or functions', async ({ page }) => {
    const urls = loads(page);
    await page.goto('/typeform');
    await ready(page);
    const entries = await page.evaluate(() => history.length);
    await click(page, 'Same name');
    await click(page, 'Change handler');
    await say(page, 'form-submit', { responseId: 'r' });
    await expect(log(page)).toContainText('submit 1 {"formId":"abc","responseId":"r"}');
    expect(urls).toHaveLength(1);

    await click(page, 'Change name');
    await expect(page.getByTitle('Survey')).toHaveAttribute('src', /#name=Grace$/);
    await ready(page);
    await click(page, 'Refresh');
    await expect.poll(() => urls.length).toBe(3);
    await ready(page);
    expect(await page.evaluate(() => history.length)).toBe(entries);
  });

  test('reports what happens in this form only, and stops with the component', async ({ page }) => {
    await page.goto('/typeform');
    await ready(page);
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.evaluate(() => {
      const forged = { type: 'form-submit', formId: 'abc', embedId: 'svelte-third-parties' };
      for (const message of [null, 'text', forged]) postMessage(message, '*');
    });
    await say(page, 'form-submit', {}, 'now');
    await say(page, 'form-started', { responseId: 'r' });
    await say(page, 'form-screen-changed', { ref: 'q' });
    await say(page, 'form-height-changed', { ref: 'q', height: 900 });
    await say(page, 'duplicate-detected');
    await say(page, 'something-new');
    await expect(log(page)).toHaveText(
      [
        'ready {"formId":"abc","isClosed":false}',
        'started {"formId":"abc","responseId":"r"}',
        'question {"formId":"abc","ref":"q"}',
        'height {"formId":"abc","ref":"q","height":900}',
        'duplicate {"formId":"abc"}'
      ].join('\n')
    );
    expect(await height(page)).toBe(400);
    await click(page, 'Remove');
    await expect(survey(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('hears a form that has moved to the address of Typeform, but no other site in its place', async ({ page }) => {
    let host = 'form.typeform.com';
    await page.route(/^https:\/\/you\.typeform\.com\//, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<script>location.replace('https://${host}/to/abc' + location.search)</script>`
      })
    );
    await page.goto('/typeform?set=moved');
    await expect(log(page)).toHaveText('ready {"formId":"abc","isClosed":false}');
    await click(page, 'Focus');
    await expect(page.getByTitle('Survey').contentFrame().getByLabel('Answer')).toBeFocused();

    host = 'example.com';
    await page.route(/^https:\/\/example\.com\//, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<script>
          parent.postMessage({ type: 'form-ready', formId: 'abc' }, '*');
          setTimeout(() => document.body.append('Other'), 50);
        </script>`
      })
    );
    await page.goto('/typeform?set=moved');
    await expect(page.getByTitle('Survey').contentFrame().getByText('Other')).toBeVisible();
    await expect(log(page)).toHaveText('');
  });

  test('follows the height of the question within the limits, and keeps the question in view', async ({ page }) => {
    await page.goto('/typeform?set=resize');
    await ready(page);
    expect(await height(page)).toBe(400);
    for (const [reported, expected] of [
      [450, 450],
      [100, 300],
      [900, 600]
    ]) {
      await say(page, 'form-height-changed', { height: reported });
      await expect.poll(() => height(page)).toBe(expected);
    }

    await survey(page).evaluate((element) => scrollTo(0, element.getBoundingClientRect().top + 300));
    await say(page, 'form-screen-changed', { ref: 'q' });
    await expect
      .poll(() => survey(page).evaluate((element) => Math.abs(element.getBoundingClientRect().top)))
      .toBeLessThan(1);
  });

  test('fills the screen of a phone from the start screen on, until the visitor closes it', async ({ page }) => {
    const urls = loads(page);
    await page.goto('/typeform?set=phone');
    await ready(page);
    expect(urls).toHaveLength(1);
    const query = new URL(urls[0]).searchParams;
    expect([query.get('force-touch'), query.get('add-placeholder-ws')]).toEqual(['true', 'true']);
    expect(await height(page)).toBe(400);

    await say(page, 'welcome-screen-hidden');
    const dialog = page.getByRole('dialog', { name: 'Survey' });
    await expect(dialog).toBeVisible();
    const size = () => dialog.evaluate((e) => [e.getBoundingClientRect().top, e.clientWidth, e.clientHeight]);
    expect(await size()).toEqual(await page.evaluate(() => [0, innerWidth, innerHeight]));
    // An opaque color, because the page lies below
    await expect(dialog).toHaveCSS('background-color', 'rgb(10, 20, 30)');
    await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
    expect(urls).toHaveLength(1);

    await click(page, 'Close');
    await expect(dialog).toHaveCount(0);
    await expect(log(page)).toContainText('close undefined');
    await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
    await expect.poll(() => urls.length).toBe(2);
  });

  test('keeps the question of a closed form when the page asks for it', async ({ page }) => {
    const urls = loads(page);
    await page.goto('/typeform?set=phoneKeep');
    await ready(page);
    await say(page, 'welcome-screen-hidden');
    await form(page).getByLabel('Answer').fill('half');
    await click(page, 'Close');
    await expect(popup(page)).toHaveCount(0);
    // Only the button that opens it again can be reached
    await expect(survey(page).locator('[inert] iframe')).toHaveCount(1);
    await click(page, 'Open the form');
    await expect(popup(page)).toBeVisible();
    await expect(survey(page).locator('[inert]')).toHaveCount(0);
    await expect(form(page).getByLabel('Answer')).toHaveValue('half');
    expect(urls).toHaveLength(1);
  });

  test('a phone is known by its browser and screen, and stays in the page when it should', async ({
    browser,
    baseURL
  }) => {
    const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
    const context = await browser.newContext({ baseURL, userAgent, screen: { width: 390, height: 844 } });
    const page = await context.newPage();
    const urls = loads(page);
    await page.goto('/typeform');
    await expect.poll(() => urls.length).toBe(1);
    expect(urls[0]).toContain('add-placeholder-ws=true');
    await page.goto('/typeform?set=phoneInline');
    await expect.poll(() => urls.length).toBe(2);
    expect(urls[1]).not.toContain('add-placeholder-ws');
    await context.close();
  });

  test('covers the page with fullScreen, also on the server', async ({ page }) => {
    const response = await page.request.get('/typeform?set=full');
    expect(await response.text()).toMatch(/class="[^"]*full[^"]*survey|class="[^"]*survey[^"]*full/);
    await page.goto('/typeform?set=full');
    expect(await survey(page).evaluate((e) => [e.clientWidth, e.clientHeight])).toEqual(
      await page.evaluate(() => [innerWidth, innerHeight])
    );
    await expect(page.getByRole('button', { name: 'Close' })).toHaveCount(0);
  });

  test('moves the focus into the form when the page asks for it', async ({ page }) => {
    await page.goto('/typeform');
    await ready(page);
    await expect(page.locator('body')).toBeFocused();
    await click(page, 'Focus');
    await expect(form(page).getByLabel('Answer')).toBeFocused();

    await page.goto('/typeform?set=focus');
    await expect(form(page).getByLabel('Answer')).toBeFocused();
  });

  test('takes the button of the last screen over when the page handles it', async ({ page }) => {
    await page.goto('/typeform?set=ending');
    await ready(page);
    expect(await page.getByTitle('Survey').getAttribute('src')).toContain(
      'typeform-embed-handle-ending-button-click=true'
    );
    await say(page, 'thank-you-screen-button-click', { ref: 'end' });
    await expect(log(page)).toContainText('ending');
  });

  test('follows a redirect of the form in the page, but never a script', async ({ page }) => {
    await page.goto('/typeform');
    await ready(page);
    await say(page, 'redirect-after-submit', { url: 'javascript:document.title="hacked"' });
    await say(page, 'thank-you-screen-redirect', { url: 'no url' });
    await say(page, 'form-started');
    await expect(log(page)).toContainText('started');
    await expect(page).not.toHaveTitle('hacked');

    const target = new URL('/typeformPopup', page.url()).href;
    await say(page, 'redirect-after-submit', { url: target });
    await expect(page).toHaveURL(target);
  });

  test('follows a redirect into a new tab or inside of the form', async ({ page, context, browserName }) => {
    await page.goto('/typeform');
    await ready(page);
    const url = new URL('/typeformPopup', page.url()).href;
    // Firefox and WebKit block a tab without a click, as with the library of Typeform
    if (browserName === 'chromium') {
      const tab = context.waitForEvent('page');
      await form(page).getByLabel('Answer').click();
      await say(page, 'redirect-after-submit', { url, target: '_blank' });
      await expect(await tab).toHaveURL(url);
    }
    const address = page.url();
    const next = 'https://form.typeform.com/to/next#name=Ada';
    await say(page, 'thank-you-screen-redirect', { url: next, target: '_self' });
    await expect(page.getByTitle('Survey')).toHaveAttribute('src', next);
    expect(page.url()).toBe(address);
    await click(page, 'Change name');
    await expect(page.getByTitle('Survey')).toHaveAttribute('src', /\/to\/abc\?.*#name=Grace$/);
    await click(page, 'Former name');
    await expect(page.getByTitle('Survey')).toHaveAttribute('src', /\/to\/abc\?.*#name=Ada$/);
  });

  test('a redirect stays inside of the form when the page says so, and no other site speaks for the form', async ({
    page
  }) => {
    await page.route(/^https:\/\/example\.com\//, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<script>
          parent.postMessage({ type: 'form-submit', formId: 'abc' }, '*');
          setTimeout(() => document.body.append('Thanks'), 50);
        </script>`
      })
    );
    await page.goto('/typeform?set=self');
    await ready(page);
    const address = page.url();
    await say(page, 'redirect-after-submit', { url: 'https://example.com/thanks', target: '_parent' });
    await expect(page.getByTitle('Survey').contentFrame().getByText('Thanks')).toBeVisible();
    expect(page.url()).toBe(address);
    await expect(log(page)).not.toContainText('submit');
    await click(page, 'Refresh');
    await expect(page.getByTitle('Survey')).toHaveAttribute('src', /\/to\/abc\?/);
  });

  test('the form on a phone starts again after a redirect inside of it', async ({ page }) => {
    await page.goto('/typeform?set=phone');
    await ready(page);
    await say(page, 'welcome-screen-hidden');
    await say(page, 'redirect-after-submit', { url: 'https://form.typeform.com/to/next', target: '_self' });
    await expect(page.getByTitle('Survey')).toHaveAttribute('src', /\/to\/next$/);
    await click(page, 'Close');
    await expect(page.getByTitle('Survey')).toHaveAttribute('src', /\/to\/abc\?/);
  });

  test('forceTouch changes the address of the form only when the page sets it', async ({ page }) => {
    await page.goto('/typeform?set=touch');
    await expect(page.getByTitle('Survey')).toHaveAttribute('src', /force-touch=true/);
    await page.goto('/typeform?set=noTouch');
    await expect(page.getByTitle('Survey')).not.toHaveAttribute('src', /force-touch/);
  });

  test('gives the ID of the visitor in Google Analytics to the form', async ({ page }) => {
    await page.addInitScript(() => {
      const dataLayer = [{ event: 'gtm.js' }, ['js'], ['config', 'G-1']];
      const gtag = (...[, id, , callback]: [string, string, string, (id: string) => void]) =>
        callback(`client of ${id}`);
      if (self === top) Object.assign(window, { dataLayer, gtag });
    });
    await page.goto('/typeform?set=ga');
    await expect(form(page)).toHaveAttribute(
      'data-received',
      '{"type":"ga-client-id","data":{"embedId":"svelte-third-parties","gaClientId":"client of G-1"}}'
    );
  });
});

test.describe('popups', () => {
  test('the server renders the buttons only', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/typeformPopup');
    await expect(page.locator('p button.mine')).toHaveText('here');
    await expect(page.locator('dialog, iframe')).toHaveCount(0);
    await context.close();
  });

  for (const close of ['Escape', 'Close']) {
    test(`opens the form on a click and gives the focus back after ${close}`, async ({ page }) => {
      const urls = loads(page);
      await page.goto('/typeformPopup');
      const button = page.getByRole('button', { name: 'here' });
      await expect(button).toHaveAttribute('aria-describedby', 'hint');
      expect(urls).toEqual([]);

      await button.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog', { name: 'Typeform' })).toBeVisible();
      await ready(page);
      expect(await popup(page).evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
      expect(new URL(urls[0]).searchParams.get('typeform-embed')).toBe('popup-blank');
      await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');

      if (close === 'Escape') await page.keyboard.press('Escape');
      else await click(page, 'Close');
      await expect(popup(page)).toHaveCount(0);
      await expect(page.locator('iframe')).toHaveCount(0);
      await expect(button).toBeFocused();
      await expect(log(page)).toHaveText('1 ready close');
    });
  }

  test('Escape inside of the form closes the popup too, and the keyboard is back in the page', async ({ page }) => {
    await page.goto('/typeformPopup');
    // with the keyboard, because Safari does not focus a button on a click
    await page.getByRole('button', { name: 'here' }).press('Enter');
    await ready(page);
    await form(page).getByLabel('Answer').click();
    await page.keyboard.press('Escape');
    await expect(popup(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'here' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(popup(page)).toBeVisible();
  });

  test('the popup has its size, and fills the screen of a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto('/typeformPopup');
    await click(page, 'here');
    expect(await box(popup(page))).toEqual([40, 40, 920, 720]);
    await click(page, 'Close');
    await click(page, 'Keep');
    expect(await box(popup(page))).toEqual([140, 120, 720, 560]);
    await click(page, 'Close');
    await click(page, 'Auto');
    expect(await box(popup(page))).toEqual([250, 200, 500, 400]);

    await page.setViewportSize({ width: 390, height: 700 });
    expect(await box(popup(page))).toEqual([0, 0, 390, 700]);
    // Over the form here, so in the color of its text
    await expect(page.getByRole('button', { name: 'Close' })).toHaveCSS('color', 'rgb(1, 2, 3)');
  });

  test('the slider comes from its side', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/typeformPopup');
    await click(page, 'Slide');
    expect(await box(popup(page))).toEqual([200, 0, 800, 800]);
    await expect(page.locator('iframe')).toHaveAttribute('src', /\/to\/right\?.*typeform-embed=popup-drawer/);
    await click(page, 'Close');
    await click(page, 'Slide from the left');
    expect(await box(popup(page))).toEqual([0, 0, 400, 800]);
    await expect(page.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
  });

  test('the form can be closed in a small window too', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/typeformPopup');
    const close = page.getByRole('button', { name: 'Close', exact: true });
    for (const [width, height] of [
      [844, 390],
      [600, 440],
      [390, 700]
    ]) {
      await page.setViewportSize({ width, height });
      for (const name of ['here', 'Auto', 'Slide', 'Slide from the left']) {
        await click(page, name);
        await expect(close, `${name} at ${width} × ${height}`).toBeInViewport({ ratio: 1 });
        const [x, y, right, bottom] = await popup(page).evaluate((element) => {
          const { left, top, right, bottom } = element.getBoundingClientRect();
          return [left, top, right, bottom];
        });
        const button = (await close.boundingBox())!;
        const inside = button.x >= x && button.y >= y && button.x < right && button.y < bottom;
        // In the color of the text over the form, and white beside it
        await expect(close).toHaveCSS('color', inside ? 'rgb(1, 2, 3)' : 'rgb(255, 255, 255)');
        if (width === 390) expect([x, y, right, bottom]).toEqual([0, 0, width, height]);
        await close.click();
        await expect(popup(page)).toHaveCount(0);
      }
    }
  });

  test('loads the form again after closing, or keeps it with keepSession', async ({ page }) => {
    const [once, kept] = [loads(page), loads(page, 'keep')];
    await page.goto('/typeformPopup');
    for (const [name, id] of [
      ['here', 'abc'],
      ['Keep', 'keep']
    ]) {
      for (const _ of [1, 2]) {
        await click(page, name);
        await ready(page, id);
        await click(page, 'Close');
        await expect(popup(page)).toHaveCount(0);
      }
    }
    expect([once.length, kept.length]).toEqual([2, 1]);
    await expect(log(page)).not.toContainText('page submitted');
  });

  test('closes itself after the visitor has sent the form', async ({ page }) => {
    await page.goto('/typeformPopup');
    await click(page, 'Auto');
    await ready(page, 'auto');
    await say(page, 'form-submit', {}, 'auto');
    await expect(popup(page)).toHaveCount(0);
    await expect(log(page)).toHaveText('0 closed itself');

    // neither a popup that is closed before nor one that is gone reports it once more
    for (const leave of ['Close', 'Remove']) {
      await click(page, 'Late');
      await ready(page, 'late');
      await say(page, 'form-submit', {}, 'late');
      if (leave === 'Remove') await page.locator('button', { hasText: leave }).dispatchEvent('click');
      else await click(page, leave);
      await expect(popup(page)).toHaveCount(0);
      await page.waitForTimeout(1200);
    }
    await expect(log(page)).toHaveText('0 closed itself late');
  });

  test('a form that is opened again at once stays open', async ({ page }) => {
    await page.goto('/typeformPopup');
    await click(page, 'Late');
    await ready(page, 'late');
    await say(page, 'form-submit', {}, 'late');
    await page.locator('button', { hasText: 'Open again' }).dispatchEvent('click');
    await page.waitForTimeout(1300);
    await expect(popup(page)).toBeVisible();
  });

  test('other elements open the popup too, also with the keyboard', async ({ page }) => {
    await page.goto('/typeformPopup');
    for (const name of ['Link', 'Text']) {
      for (const key of ['', 'Enter', 'Space']) {
        const element = page.getByRole('button', { name, exact: true });
        await element.focus();
        await expect(element).toBeFocused();
        if (key) await page.keyboard.press(key);
        else await element.click();
        await expect(popup(page)).toBeVisible();
        await click(page, 'Close');
        await expect(popup(page)).toHaveCount(0);
      }
    }
    // The address is for visitors without JavaScript
    expect(new URL(page.url()).hash).toBe('');
  });

  test('the page opens and closes a popup itself', async ({ page }) => {
    await page.goto('/typeformPopup');
    await click(page, 'Open mine');
    await ready(page, 'mine');
    await click(page, 'Close');
    await expect(popup(page)).toHaveCount(0);
    await click(page, 'Open for a moment');
    await expect(popup(page)).toBeVisible();
    await expect(popup(page)).toHaveCount(0);
  });

  test('a popup that disappears leaves a page that scrolls', async ({ page }) => {
    await page.goto('/typeformPopup');
    await click(page, 'Late');
    await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
    await page.locator('button', { hasText: 'Remove' }).dispatchEvent('click');
    await expect(popup(page)).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
  });
});

test.describe('beside the page', () => {
  const launcher = (page: Page) => page.getByRole('button', { name: 'Open form' });
  const tab = (page: Page) => page.getByRole('button', { name: 'Launch me' });
  const rect = (element: Locator) =>
    element.evaluate((node) => {
      const { left, top, right, bottom } = node.getBoundingClientRect();
      return [left, top, right, bottom].map(Math.round);
    });
  const isModal = (page: Page) => popup(page).evaluate((dialog) => dialog.matches(':modal'));

  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

  test('the server renders nothing that would need inline styles', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
    const page = await context.newPage();
    for (const query of ['', '?custom=red']) {
      const html = await (await page.goto(`/typeformPopover${query}`))!.text();
      expect(html).not.toMatch(/<dialog|<iframe|style="(?!height: 3000px|display: contents)/);
    }
    await context.close();
  });

  for (const [name, id, place] of [
    ['Open form', 'abc', [584, 124, 984, 704]],
    ['Launch me', 'tab', [600, 110, 1000, 690]]
  ] as const) {
    test(`"${name}" shows the form beside a page that stays usable`, async ({ page }) => {
      await page.setViewportSize({ width: 1000, height: 800 });
      const urls = loads(page, id);
      await page.goto('/typeformPopover');
      const button = page.getByRole('button', { name });
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      expect(urls).toEqual([]);

      await button.press('Enter');
      await ready(page, id);
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('dialog', { name: 'Typeform' })).toBeVisible();
      expect(await rect(popup(page))).toEqual(place);
      expect(await isModal(page)).toBe(false);
      await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
      await expect(page.getByRole('button', { name: 'Close', exact: true })).toHaveCount(0);
      await page.getByLabel('Page').fill('still there');

      // The form comes after the button, also for the keyboard
      await button.focus();
      await page.keyboard.press('Tab');
      expect(await popup(page).evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);

      await button.click();
      await expect(popup(page)).toHaveCount(0);
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('iframe')).toHaveCount(0);
      await expect(log(page)).toContainText('close');
    });
  }

  test('the page above and below the tab can be clicked', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto('/typeformPopover');
    const covered = (x: number) => page.evaluate((x) => !!document.elementFromPoint(x, 150)?.closest('.sidetab'), x);
    await expect(tab(page)).toBeVisible();
    expect(await covered(980)).toBe(false);
    await tab(page).click();
    await ready(page, 'tab');
    expect(await covered(580)).toBe(false);
    expect(await covered(980)).toBe(true);
    await tab(page).click();
    await expect(popup(page)).toHaveCount(0);
  });

  test('Escape closes the form, and only a visitor who was in it gets back to the button', async ({ page }) => {
    await page.goto('/typeformPopover');
    for (const [button, id] of [
      [launcher(page), 'abc'],
      [tab(page), 'tab']
    ] as const) {
      await button.press('Enter');
      await ready(page, id);
      await form(page, id).getByLabel('Answer').click();
      await page.keyboard.press('Escape');
      await expect(popup(page)).toHaveCount(0);
      await expect(button).toBeFocused();

      await button.press('Enter');
      await ready(page, id);
      await page.getByLabel('Page').click();
      await page.keyboard.press('Escape');
      await expect(popup(page)).toHaveCount(0);
      await expect(page.getByLabel('Page')).toBeFocused();
    }
  });

  test('Escape that belongs to another dialog or to an input method leaves the form alone', async ({ page }) => {
    await page.goto('/typeformPopover');
    await launcher(page).click();
    await ready(page);
    await page.getByLabel('Page').evaluate((input) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, isComposing: true }));
      const other = document.body.appendChild(document.createElement('dialog'));
      other.append(document.createElement('button'));
      other.showModal();
    });
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await expect(popup(page)).toHaveAccessibleName('Typeform');
  });

  test('fills a small window, where the page behind it cannot be used', async ({ page }) => {
    await page.goto('/typeformPopover');
    for (const [width, height] of [
      [390, 700],
      [844, 390]
    ]) {
      await page.setViewportSize({ width, height });
      for (const [button, id] of [
        [launcher(page), 'abc'],
        [tab(page), 'tab']
      ] as const) {
        await button.press('Enter');
        await ready(page, id);
        expect(await rect(popup(page))).toEqual([0, 0, width, height]);
        expect(await isModal(page)).toBe(true);
        await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
        const close = page.getByRole('button', { name: 'Close', exact: true });
        await expect(close).toBeInViewport({ ratio: 1 });
        await expect(close).toHaveCSS('color', 'rgb(1, 2, 3)');
        await close.click();
        await expect(popup(page)).toHaveCount(0);
        await expect(button).toBeFocused();
      }
    }

    const own = page.getByRole('button', { name: 'Open it' });
    await own.press('Enter');
    await ready(page);
    await click(page, 'Close');
    await expect(own).toBeFocused();
  });

  test('the focus goes back to the button also when the window has become small', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto('/typeformPopover');
    for (const [button, id] of [
      [launcher(page), 'abc'],
      [tab(page), 'tab']
    ] as const) {
      await page.setViewportSize({ width: 1000, height: 800 });
      await button.press('Enter');
      await ready(page, id);
      await form(page, id).getByLabel('Answer').click();
      await page.setViewportSize({ width: 390, height: 700 });
      await expect.poll(() => isModal(page)).toBe(true);
      await click(page, 'Close');
      await expect(popup(page)).toHaveCount(0);
      await expect(button).toBeFocused();
    }
  });

  test('fits into a low window, and another size of the window does not load the form again', async ({ page }) => {
    await page.goto('/typeformPopover');
    for (const [button, id] of [
      [launcher(page), 'abc'],
      [tab(page), 'tab']
    ] as const) {
      const urls = loads(page, id);
      await page.setViewportSize({ width: 600, height: 440 });
      await button.click();
      await ready(page, id);
      await expect(popup(page)).toBeInViewport({ ratio: 1 });
      await expect(button).toBeInViewport({ ratio: 1 });
      await page.setViewportSize({ width: 390, height: 700 });
      await expect.poll(() => isModal(page)).toBe(true);
      await page.setViewportSize({ width: 1000, height: 800 });
      await expect.poll(() => isModal(page)).toBe(false);
      expect(urls).toHaveLength(1);
      await button.click();
      await expect(popup(page)).toHaveCount(0);
    }
  });

  test('the message and the dot are there until the visitor opens the form', async ({ page }) => {
    await page.goto('/typeformPopover');
    const dot = page.locator('.dot');
    await expect(page.getByText('Any questions?').locator('b')).toHaveText('questions');
    await click(page, 'Hide the message');
    await expect(page.getByText('Any questions?')).toHaveCount(0);
    await expect(dot).toBeVisible();
    await launcher(page).click();
    await expect(dot).toHaveCount(0);

    await page.reload();
    await expect(page.getByText('Any questions?')).toBeVisible();
    await expect(dot).toHaveCount(0);
    // The storage of Typeform's own library, eight days later
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.tfNotificationData);
      data.abc.hideUntilTime -= 8 * 24 * 60 * 60 * 1000;
      localStorage.tfNotificationData = JSON.stringify(data);
    });
    await page.reload();
    await expect(dot).toBeVisible();
    await page.evaluate(() => (localStorage.tfNotificationData = 'broken'));
    await page.reload();
    await expect(dot).toBeVisible();
    await launcher(page).click();
    await expect(page.getByText('Any questions?')).toHaveCount(0);
  });

  test('the buttons look as the page says', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    const urls = loads(page);
    await page.goto('/typeformPopover?custom=red');
    const button = page.getByRole('button', { name: 'Ask us' });
    await expect(button).toHaveClass(/mine/);
    await expect(button.locator('img')).toHaveAttribute('src', '/icon.svg');
    await expect(button).toHaveCSS('background-color', 'rgb(255, 0, 0)');
    // Text is no HTML
    await expect(page.getByText('<b>Hi</b>')).toBeVisible();

    // In the sandbox the dot comes back, and keepSession keeps the form
    for (const _ of [1, 2]) {
      await button.click();
      await ready(page);
      expect(await rect(popup(page))).toEqual([684, 504, 984, 704]);
      await button.click();
      await expect(popup(page)).toHaveCount(0);
    }
    expect(urls).toHaveLength(1);
    expect(urls[0]).not.toContain('disable-auto-focus');
    await expect(log(page)).toHaveText('click click close click click close');
    expect(await page.evaluate(() => localStorage.tfNotificationData)).toBeUndefined();

    const feedback = page.getByRole('button', { name: 'Feedback' });
    await expect(feedback.locator('i')).toHaveText('!');
    await expect(feedback).toHaveCSS('color', 'rgb(1, 2, 3)');
    await expect(feedback).toHaveCSS('font-size', '14px');
    expect(await rect(feedback)).toEqual([970, 40, 1000, 160]);
    await feedback.click();
    await ready(page, 'tab');
    expect(await rect(popup(page))).toEqual([700, 40, 1000, 240]);
    expect(await rect(feedback)).toEqual([670, 40, 700, 160]);
    await say(page, 'form-submit', {}, 'tab');
    await expect(popup(page)).toHaveCount(0);
  });

  test('the icon is readable on every color', async ({ page }) => {
    for (const [color, text] of [
      ['red', '255, 255, 255'],
      ['%23ffee00', '0, 0, 0'],
      ['hsl(200 80% 90%)', '0, 0, 0'],
      ['navy', '255, 255, 255']
    ]) {
      await page.goto(`/typeformPopover?custom=${color}`);
      const button = page.getByRole('button', { name: 'Ask us' });
      const shown = await button.evaluate((element) => {
        const context = document.createElement('canvas').getContext('2d')!;
        context.fillStyle = getComputedStyle(element).color;
        context.fillRect(0, 0, 1, 1);
        return context.getImageData(0, 0, 1, 1).data.slice(0, 3).join(', ');
      });
      expect(shown, color).toBe(text);
    }
  });
});

test.describe('opening by itself', () => {
  const opened = (page: Page) => expect(popup(page)).toBeVisible();
  const stays = async (page: Page) => {
    await page.waitForTimeout(500);
    await expect(popup(page)).toHaveCount(0);
  };

  for (const kind of ['popover', 'sidetab']) {
    test(`a ${kind} does not take the focus from what the visitor types`, async ({ page }) => {
      await page.goto(`/typeformPopover?kind=${kind}&open=time&value=300`);
      await page.getByLabel('Page').click();
      await ready(page);
      await page.keyboard.type('hello');
      await expect(page.getByLabel('Page')).toHaveValue('hello');
      await expect(page.locator('iframe')).toHaveAttribute('src', /disable-auto-focus=true/);
      await page.keyboard.press('Escape');
      await expect(popup(page)).toHaveCount(0);
    });
  }

  test('a popup at once, without an empty button', async ({ page }) => {
    await page.goto('/typeformPopover?kind=popup&open=load');
    await opened(page);
    await ready(page);
    await click(page, 'Close');
    await expect(popup(page)).toHaveCount(0);
    await expect(page.locator('[aria-haspopup]')).toHaveCount(0);
    await stays(page);
  });

  test('when the mouse leaves the page at the top', async ({ page }) => {
    await page.goto('/typeformPopover?kind=slider&open=exit&value=20');
    await expect(page.getByRole('button', { name: 'Slide' })).toBeVisible();
    await page.mouse.move(300, 5);
    await page.mouse.move(300, 10);
    await stays(page);
    await page.mouse.move(300, 300);
    await page.mouse.move(300, 50);
    await stays(page);
    await page.mouse.move(300, 15);
    await opened(page);
  });

  test('not when a finger touches the top of the page', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true });
    const page = await context.newPage();
    await page.goto('/typeformPopover?kind=slider&open=exit&value=60');
    await expect(page.getByRole('button', { name: 'Slide' })).toBeVisible();
    await page.touchscreen.tap(300, 300);
    await page.touchscreen.tap(300, 20);
    await stays(page);
    await context.close();
  });

  test('when the visitor has scrolled far enough', async ({ page }) => {
    await page.goto('/typeformPopover?kind=popover&open=scroll&value=50');
    await expect(page.getByRole('button', { name: 'Open form' })).toBeVisible();
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight * 0.4));
    await stays(page);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight * 0.55));
    await opened(page);
    await page.keyboard.press('Escape');
    await page.evaluate(() => scrollTo(0, 0));
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await stays(page);
  });

  test('only once, new props do not start the time again, and a visitor who was faster is left alone', async ({
    page
  }) => {
    await page.clock.install();
    await page.goto('/typeformPopover?kind=popover&open=time&value=5000');
    const launcher = page.getByRole('button', { name: 'Open form' });
    await expect(launcher).toBeVisible();
    await page.clock.runFor(3000);
    await click(page, 'New props');
    await page.clock.runFor(2500);
    await opened(page);
    await launcher.click();
    await expect(popup(page)).toHaveCount(0);
    await click(page, 'New props');
    await page.clock.runFor(9000);
    await expect(popup(page)).toHaveCount(0);

    await page.reload();
    await launcher.click();
    await opened(page);
    await launcher.click();
    await page.clock.runFor(9000);
    await expect(popup(page)).toHaveCount(0);

    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(launcher).toBeVisible();
    await click(page, 'Remove');
    await page.clock.runFor(9000);
    // Opening the form would write it
    expect(await page.evaluate(() => localStorage.tfNotificationData)).toBeUndefined();
  });

  test('not again after closing with preventReopenOnClose', async ({ page, context }) => {
    for (const prevent of ['', '&prevent']) {
      await page.goto(`/typeformPopover?kind=sidetab&open=load${prevent}`);
      await opened(page);
      await page.keyboard.press('Escape');
      await expect(popup(page)).toHaveCount(0);
    }
    expect((await context.cookies()).map(({ name, value }) => `${name}=${value}`)).toEqual(['tf-abc-closed=true']);
    await page.reload();
    await stays(page);
    await click(page, 'Launch me');
    await opened(page);
  });

  test('not beside another form with respectOpenModals', async ({ page }) => {
    for (const [id, respect, forms] of [
      ['other', '', 2],
      ['other', 'all', 1],
      ['other', 'same', 2],
      ['first', 'same', 1],
      ['https://form.typeform.com/to/first', 'same', 1]
    ] as const) {
      await page.goto(`/typeformPopover?kind=two&id=${id}&open=load${respect && `&respect=${respect}`}`);
      await ready(page, 'first');
      await expect(popup(page), `${id} ${respect}`).toHaveCount(forms);
    }
  });

  test('the form that is there counts, not the one before it', async ({ page }) => {
    await page.goto('/typeformPopover?kind=two&id=first&open=time&value=2500&respect=same');
    await ready(page, 'first');
    await say(page, 'form-submit', {}, 'first');
    await click(page, 'Other form');
    await ready(page, 'other');
    await ready(page, 'first');
    await expect(popup(page)).toHaveCount(2);
    await expect(log(page)).toHaveText('');
  });

  test('nothing but the ID of the form is saved, and only when the page asks for it', async ({ page, context }) => {
    await page.addInitScript(() => {
      const { getItem } = Storage.prototype;
      Storage.prototype.getItem = function (key) {
        document.documentElement.dataset.read = key;
        return getItem.call(this, key);
      };
    });
    const id = encodeURIComponent('https://form.typeform.com/to/abc?utm_source=mail#name=Ada');
    await page.goto(`/typeformPopover?kind=two&id=${id}&open=load&prevent`);
    await ready(page);
    await click(page, 'Launch me');
    await expect(popup(page)).toHaveCount(1);
    expect((await context.cookies()).map(({ name }) => name)).toEqual(['tf-abc-closed']);
    await expect(page.locator('html')).not.toHaveAttribute('data-read', 'tfNotificationData');
  });
});
