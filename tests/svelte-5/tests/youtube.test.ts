import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Stands in for the YouTube IFrame Player API, which plays from `www.youtube.com` unless `host` is set. */
const stubPlayerApi = (page: Page) =>
  page.route('https://www.youtube.com/iframe_api', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.YT = {
        ready: (callback) => callback(),
        Player: class {
          constructor(element, { host = 'https://www.youtube.com', videoId, events }) {
            this.iframe = element;
            if (element.localName !== 'iframe') {
              this.iframe = document.createElement('iframe');
              this.iframe.src = host + '/embed/' + videoId;
              element.replaceWith(this.iframe);
            }
            this.listeners = events;
            setTimeout(() => events.onReady({ target: this }));
          }
          addEventListener(name, listener) {
            this.listeners[name] = listener;
          }
          playVideo() {
            this.iframe.dataset.playing = '';
            this.iframe.onclick = () => this.emitState(2);
            this.emitState(1);
          }
          emitState(data) {
            setTimeout(() => this.listeners.onStateChange?.({ target: this, data }));
          }
        }
      };`
    })
  );

test('the server renders the poster and a link to the video', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.route(/ytimg\.com/, (route) => route.abort());
  await page.goto('/youtube');

  const embed = page.locator('lite-youtube');
  await expect(embed).toHaveCSS('background-image', 'url("https://i.ytimg.com/vi/ogfYd705cRs/hqdefault.jpg")');
  await expect(embed.getByRole('link', { name: 'Play "Next.js Conf"' })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=ogfYd705cRs'
  );
  await context.close();
});

for (const { width, missing, expected } of [
  { width: 300, missing: 'none', expected: 'sddefault' },
  { width: 1280, missing: 'none', expected: 'hq720' },
  { width: 1280, missing: 'hq720', expected: 'sddefault' }
]) {
  test(`shows the ${expected} poster at a width of ${width}px when ${missing} is missing`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route('https://i.ytimg.com/vi_webp/**', (route) => {
      const size = route.request().url().includes(missing) ? 'width="120" height="90"' : 'width="1280" height="720"';
      return route.fulfill({
        contentType: 'image/svg+xml',
        body: `<svg xmlns="http://www.w3.org/2000/svg" ${size}/>`
      });
    });
    await page.goto('/youtubeEvents');
    await expect(page.locator('lite-youtube')).toHaveCSS(
      'background-image',
      `url("https://i.ytimg.com/vi_webp/ogfYd705cRs/${expected}.webp")`
    );
  });
}

test('js-api gives access to the player, which uses the privacy-enhanced host', async ({ page }) => {
  await stubPlayerApi(page);
  await page.goto('/youtubeApi');
  const embed = page.locator('lite-youtube').first();
  await expect(embed.getByRole('button')).toBeVisible();
  await expect(embed).toHaveCSS('background-image', /custom\.jpg/);
  await expect(page.locator('lite-youtube').last()).not.toHaveAttribute('js-api');

  await embed.evaluate(async (element) => {
    const player = await (element as unknown as { getYTPlayer(): Promise<{ playVideo(): void }> }).getYTPlayer();
    player.playVideo();
  });
  const iframe = embed.locator('iframe');
  await expect(iframe).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/ogfYd705cRs');
  await expect(iframe).toHaveAttribute('data-playing');
});

const pretendIPhone = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperties(navigator, {
      vendor: { value: 'Apple Computer, Inc.' },
      platform: { value: 'iPhone' }
    });
  });

for (const device of ['a desktop', 'an iPhone']) {
  test(`calls the current event handlers on ${device}`, async ({ page }) => {
    if (device === 'an iPhone') await pretendIPhone(page);
    await stubPlayerApi(page);
    await page.goto('/youtubeEvents');
    const embed = page.locator('lite-youtube');
    const log = page.locator('output');

    if (device === 'an iPhone') await expect(log).toHaveText('first ready function');
    await embed.getByRole('button').click();
    await expect(log).toHaveText('first ready function, first state 1');

    await page.getByRole('button', { name: 'Change handlers' }).click();
    // still the player that plays, not a new one
    await expect(embed.locator('iframe')).toHaveAttribute('data-playing');
    await embed.locator('iframe').dispatchEvent('click');
    await expect(log).toHaveText('first ready function, first state 1, second state 2');
  });
}

test('still plays when a content blocker stops the player API', async ({ page }) => {
  const errors: unknown[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.route('https://www.youtube.com/iframe_api', (route) => route.abort());
  await page.goto('/youtubeEvents');
  const embed = page.locator('lite-youtube');
  await embed.getByRole('button').click();
  await expect(embed.locator('iframe')).toHaveAttribute(
    'src',
    /^https:\/\/www\.youtube-nocookie\.com\/embed\/ogfYd705cRs\?autoplay=1/
  );

  const outcome = await embed.evaluate((element) =>
    (element as unknown as { getYTPlayer(): Promise<unknown> }).getYTPlayer().then(
      () => 'resolved',
      () => 'rejected'
    )
  );
  expect(outcome).toBe('rejected');
  expect(errors).toEqual([]);
});

for (const via of ['a hard load', 'client-side navigation']) {
  test(`prepares the privacy-enhanced player on iPhone after ${via}`, async ({ page }) => {
    await pretendIPhone(page);
    await stubPlayerApi(page);
    if (via === 'a hard load') {
      await page.goto('/youtube');
    } else {
      await page.goto('/');
      await page.getByRole('link', { name: 'YouTube' }).click();
    }

    const embed = page.locator('lite-youtube');
    const iframe = embed.locator('iframe');
    await expect(iframe).toHaveAttribute(
      'src',
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/ogfYd705cRs\?controls=0&/
    );

    // the second element is created after the definition, so it takes the overrides from the prototype
    await page.getByRole('button', { name: 'Change video' }).click();
    await expect(iframe).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/jNQXAC9IVRw\?/);

    await embed.getByRole('button').click();
    await expect(iframe).toHaveAttribute('data-playing');
  });
}
