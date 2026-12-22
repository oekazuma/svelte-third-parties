import { expect, test } from './fixtures';

test('every route renders on the server without third-party scripts', async ({ request }) => {
  for (const path of ['/ga', '/gaOptions', '/gtm', '/gtmUrl', '/youtube', '/maps', '/embedOptions']) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html, path).not.toContain('googletagmanager.com');
    expect(html, path).not.toContain('onload=');
  }
});

for (const via of ['a hard load', 'client-side navigation']) {
  test(`YouTubeEmbed upgrades the element after ${via}`, async ({ page }) => {
    if (via === 'a hard load') {
      await page.goto('/youtube');
    } else {
      await page.goto('/');
      await page.getByRole('link', { name: 'YouTube' }).click();
    }

    const embed = page.locator('lite-youtube');
    await expect(embed).toHaveAttribute('params', 'controls=0');
    await expect(embed).toHaveCSS('height', '300px');
    await expect(embed).toHaveCSS('position', 'relative');
    await expect(embed).toHaveCSS('background-image', /ogfYd705cRs/);
    await expect(embed.getByRole('button', { name: 'Play "Next.js Conf"' })).toBeVisible();
  });
}

test('YouTubeEmbed replaces the element when the video changes', async ({ page }) => {
  await page.goto('/youtube');
  const embed = page.locator('lite-youtube');
  await expect(embed).toHaveCSS('background-image', /ogfYd705cRs/);

  await page.getByRole('button', { name: 'Change video' }).click();
  await expect(embed).toHaveCount(1);
  await expect(embed).toHaveCSS('background-image', /jNQXAC9IVRw/);
  await expect(embed.locator('.lyt-playbtn')).toHaveCount(1);
});

test('GoogleMapsEmbed renders the iframe', async ({ page }) => {
  await page.goto('/maps');
  const iframe = page.getByTitle('Google Maps');
  await expect(iframe).toHaveAttribute(
    'src',
    'https://www.google.com/maps/embed/v1/place?key=KEY&q=Brooklyn+Bridge%2C+New+York%2C+NY'
  );
  await expect(iframe).toHaveAttribute('loading', 'lazy');
  await expect(iframe).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  await expect(iframe).toHaveAttribute('style', /width: 100%/);
  await expect(iframe).toHaveCSS('height', '200px');
  await expect(iframe).toHaveCSS('border-top-width', '0px');
});

test('GoogleMapsEmbed passes other attributes to the iframe', async ({ page, request }) => {
  // Svelte adds inline handlers to an iframe with spread attributes, which a strict CSP blocks
  const html = await (await request.get('/maps')).text();
  expect(html).toContain('data-testid="map"');
  expect(html).not.toMatch(/ on(load|error)=/);
  // the browser would show it instead of `src`
  expect(html).not.toContain('srcdoc');

  let requests = 0;
  page.on('request', (sent) => {
    if (sent.url().includes('/maps/embed/v1/view')) requests++;
  });
  await page.goto('/maps');
  const iframe = page.getByTestId('map');
  await expect(iframe).toHaveAttribute('aria-describedby', 'note');
  await expect(iframe).toHaveAttribute('referrerpolicy', 'origin');
  await expect(iframe).toHaveAttribute('src', /maptype=satellite/);
  await expect(iframe).not.toHaveAttribute('srcdoc');
  await page.waitForLoadState('networkidle');
  expect(requests).toBe(1);
});

test('the size props only override the sizes in style when they are set', async ({ page }) => {
  await page.goto('/embedOptions');
  const embed = page.locator('lite-youtube');
  await expect(embed).toHaveCSS('width', '320px');
  await expect(embed).toHaveCSS('max-width', 'none');

  const map = page.getByTitle('Google Maps');
  await expect(map).toHaveCSS('width', '300px');
  await expect(map).toHaveCSS('height', '120px');
});

test('YouTubeEmbed keeps the element when its size or title changes', async ({ page }) => {
  await page.goto('/embedOptions');
  const embed = page.locator('lite-youtube');
  await expect(embed).toHaveCSS('background-image', /ogfYd705cRs/);
  await embed.evaluate((element) => element.setAttribute('data-original', ''));

  await page.getByRole('button', { name: 'Resize' }).click();
  await expect(embed).toHaveCSS('height', '100px');
  await page.getByRole('button', { name: 'Rename' }).click();
  await expect(embed).toHaveAttribute('data-title', 'Second title');

  await expect(embed).toHaveAttribute('data-original', '');
  await expect(embed).toHaveCSS('width', '320px');
  await expect(embed).toHaveCSS('background-image', /ogfYd705cRs/);
});
