import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Stands in for the booking page. Like the real one it takes a prefill only once it is shown, and only when
 * `embed_domain` is the host of the page around it.
 */
async function stubCalendly(page: Page) {
  await page.route('https://calendly.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><button>Schedule</button><script>
        const params = new URLSearchParams(location.search);
        const root = document.documentElement.dataset;
        const send = (event, payload = {}) => parent.postMessage({ event: 'calendly.' + event, payload }, '*');
        let shown = false;
        addEventListener('message', ({ data, origin }) => {
          if (data.event !== 'calendly.prefill' || !shown || new URL(origin).host !== params.get('embed_domain')) return;
          root.prefill = JSON.stringify(data.payload);
          root.count = Number(root.count ?? 0) + 1;
        });
        addEventListener('keydown', ({ key }) => {
          if (key === 'Escape' && params.get('embed_type').startsWith('Popup')) send('close_popup');
        });
        addEventListener('click', () => send('event_scheduled', { event: { uri: 'e' }, invitee: { uri: 'i' } }));
        setTimeout(() => {
          shown = true;
          send('event_type_viewed');
        }, 100);
      </script>`
    })
  );
}

const booking = (page: Page, name = 'Book a call') => page.frameLocator(`iframe[title="${name}"]`);
const popup = (page: Page) => page.getByRole('dialog');

test('the server renders the space of the booking page and no popup', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/calendly');
  await expect(page.locator('.booking')).toHaveCSS('height', '400px');
  await expect(page.locator('iframe')).toHaveCount(0);
  // an inline style would need 'unsafe-inline' in a CSP
  const widget = page.getByRole('button', { name: 'Schedule time with me' });
  await expect(widget).toHaveCSS('background-color', 'rgb(0, 162, 255)');
  await expect(widget).toHaveCSS('color', 'rgb(255, 255, 255)');
  expect(await widget.getAttribute('style')).toBeNull();

  await page.goto('/calendlyPopup');
  await expect(page.getByRole('button', { name: 'here' })).toBeVisible();
  await expect(page.locator('dialog, iframe')).toHaveCount(0);
  await context.close();
});

test('shows the booking page without a script and without the name in the URL', async ({ page }) => {
  await stubCalendly(page);
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/calendly?utm_source=news');

  await expect(booking(page).locator('html')).toHaveAttribute(
    'data-prefill',
    JSON.stringify({ name: 'Ada', email: 'ada@example.com' })
  );
  const { host } = new URL(page.url());
  await expect(page.locator('.booking iframe')).toHaveAttribute(
    'src',
    `https://calendly.com/you/30min?utm_source=news&hide_gdpr_banner=1&embed_domain=${encodeURIComponent(host)}&embed_type=Inline`
  );
  await expect(page.locator('.booking > *')).toHaveCount(1);
  expect(requests.filter((url) => new URL(url).host !== host)).toHaveLength(1);
});

test('loads a booking page far below only when the visitor comes near', async ({ page }) => {
  await stubCalendly(page);
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/calendly');
  await expect(booking(page).getByRole('button')).toBeVisible();
  await expect(page.locator('.loading')).toHaveText('One moment');
  expect(requests.some((url) => url.includes('/later'))).toBe(false);

  await page.locator('.loading').scrollIntoViewIfNeeded();
  await expect(booking(page, 'Calendly Scheduling Page').getByRole('button')).toBeVisible();
  await expect(page.locator('.loading')).toHaveCount(0);
});

test('sends a changed prefill without loading the page again', async ({ page }) => {
  await stubCalendly(page);
  await page.goto('/calendly');
  const html = booking(page).locator('html');
  await expect(html).toHaveAttribute('data-count', '1');

  await page.getByRole('button', { name: 'Same name' }).click();
  await page.getByRole('button', { name: 'Change name' }).click();
  await expect(html).toHaveAttribute('data-prefill', JSON.stringify({ name: 'Grace', email: 'ada@example.com' }));
  await expect(html).toHaveAttribute('data-count', '2');
});

test('shows that it loads until the present iframe has loaded, also for an earlier URL', async ({ page }) => {
  await stubCalendly(page);
  await page.goto('/calendly');
  const parts = page.locator('.booking > *');
  await expect(parts).toHaveCount(1);
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route('https://calendly.com/**', async (route) => {
    await held;
    await route.fallback();
  });

  const change = page.getByRole('button', { name: 'Change type' });
  await change.click();
  await expect(page.locator('.booking iframe')).toHaveAttribute('src', /\/you\/60min\?/);
  await expect(parts).toHaveCount(2);
  await change.click();
  await expect(page.locator('.booking iframe')).toHaveAttribute('src', /\/you\/30min\?/);
  await expect(parts).toHaveCount(2);

  answer();
  await expect(parts).toHaveCount(1);
});

test('another URL adds no entry to the history', async ({ page }) => {
  await stubCalendly(page);
  await page.goto('/calendly');
  await expect(booking(page).locator('html')).toHaveAttribute('data-count', '1');
  const entries = await page.evaluate(() => history.length);

  await page.getByRole('button', { name: 'Change type' }).click();
  await expect(page.locator('.booking iframe')).toHaveAttribute('src', /\/you\/60min\?/);
  await expect(booking(page).locator('html')).toHaveAttribute('data-count', '1');
  expect(await page.evaluate(() => history.length)).toBe(entries);
});

test('reports the events of Calendly only, and stops with the component', async ({ page }) => {
  await stubCalendly(page);
  await page.goto('/calendly');
  const events = page.locator('output');
  await expect(events).toHaveText('calendly.event_type_viewed {}');

  // neither other pages nor messages without an object may break it
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.evaluate(() => {
    for (const message of [null, 'text', { event: 'calendly.event_scheduled', payload: {} }]) postMessage(message, '*');
  });
  await booking(page).getByRole('button').click();
  const scheduled = 'calendly.event_scheduled {"event":{"uri":"e"},"invitee":{"uri":"i"}}';
  await expect(events).toHaveText(`calendly.event_type_viewed {} ${scheduled}`);
  expect(errors).toEqual([]);

  await page.getByRole('button', { name: 'Stop listening' }).click();
  await booking(page).getByRole('button').click();
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)));
  await expect(events).toHaveText(`calendly.event_type_viewed {} ${scheduled}`);
});

test('the button opens a popup that Escape closes, also from inside of the booking page', async ({ page }) => {
  await stubCalendly(page);
  await page.goto('/calendlyPopup');
  const button = page.getByRole('button', { name: 'here' });
  await expect(page.locator('iframe')).toHaveCount(0);

  // with the keyboard, because Safari does not focus a button on a click
  await button.press('Enter');
  const frame = booking(page, 'Calendly Scheduling Page');
  await expect(popup(page)).toHaveAccessibleName('Calendly Scheduling Page');
  await expect(frame.locator('html')).toHaveAttribute('data-prefill', '{"name":"Ada"}');
  await expect(page.locator('iframe')).toHaveAttribute('src', /embed_type=PopupText$/);
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
  await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');

  await page.keyboard.press('Escape');
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(popup(page)).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(page.locator('html')).toHaveCSS('overflow-y', 'visible');

  await button.press('Enter');
  await expect(frame.locator('html')).toHaveAttribute('data-count', '1');
  await frame.locator('body').press('Escape');
  await expect(popup(page)).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(page.locator('output')).toHaveText('false false 0 2');
});

test('the floating button opens a popup that its button and a click outside close', async ({ page }) => {
  await stubCalendly(page);
  await page.goto('/calendlyPopup');
  const button = page.getByRole('button', { name: /Talk to us/ });
  await expect(button).toHaveText(/powered by Calendly/);
  await expect(button).toHaveCSS('background-color', 'rgb(18, 52, 86)');
  await expect(button).toHaveCSS('color', 'rgb(254, 220, 186)');
  await expect(button).toBeInViewport();

  for (const close of [() => page.getByRole('button', { name: 'Close' }).click(), () => page.mouse.click(5, 300)]) {
    await button.click();
    await expect(booking(page, 'Our calendar').getByRole('button')).toBeVisible();
    await expect(page.locator('iframe')).toHaveAttribute('src', /embed_type=PopupWidget$/);
    await close();
    await expect(popup(page)).toHaveCount(0);
    await expect(page.locator('iframe')).toHaveCount(0);
  }
});

test('PopupModal follows `open` and reports only what the visitor closes', async ({ page }) => {
  await stubCalendly(page);
  await page.goto('/calendlyPopup');
  const state = page.locator('output');
  const button = page.getByRole('button', { name: 'Open mine' });

  for (const closed of [1, 2]) {
    await button.click();
    await expect(popup(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popup(page)).toHaveCount(0);
    await expect(state).toHaveText(`false false ${closed} 0`);
  }

  // closed by the page
  const other = page.getByRole('button', { name: 'Open for a moment' });
  await other.press('Enter');
  await expect(popup(page)).toBeVisible();
  await expect(popup(page)).toHaveCount(0);
  await expect(other).toBeFocused();
  await expect(state).toHaveText('false false 2 0');

  // closed by the visitor, without a handler that sets it
  await other.click();
  await expect(popup(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(state).toHaveText('false false 3 0');
});

test('the popup fills a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await stubCalendly(page);
  await page.goto('/calendlyPopup');
  await page.getByRole('button', { name: 'here' }).click();
  await expect(booking(page, 'Calendly Scheduling Page').getByRole('button')).toBeVisible();
  expect(await page.locator('iframe').boundingBox()).toEqual({ x: 0, y: 50, width: 375, height: 617 });
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(popup(page)).toHaveCount(0);
});
