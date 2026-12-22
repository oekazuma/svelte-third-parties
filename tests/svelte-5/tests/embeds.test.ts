import { expect, test } from './fixtures';

test('every route renders on the server without third-party scripts', async ({ request }) => {
  for (const path of ['/ga', '/gaOptions', '/gtm', '/youtube', '/maps']) {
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
