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
            setTimeout(() => events.onReady({ target: this }));
          }
          playVideo() {
            this.iframe.dataset.playing = '';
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

test('switches to the sharper poster when there is one', async ({ page }) => {
  await page.route('https://i.ytimg.com/vi_webp/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"/>'
    })
  );
  await page.goto('/youtube');
  await expect(page.locator('lite-youtube')).toHaveCSS('background-image', /vi_webp\/ogfYd705cRs\/sddefault\.webp/);
});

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

for (const via of ['a hard load', 'client-side navigation']) {
  test(`prepares the privacy-enhanced player on iPhone after ${via}`, async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperties(navigator, {
        vendor: { value: 'Apple Computer, Inc.' },
        platform: { value: 'iPhone' }
      });
    });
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
