import { expect, test, vi } from 'vite-plus/test';
import { Clarity } from '#lib/clarity/clarity.ts';
import { isTrackingEnabled, load, trackEvent, trackPageview } from '#lib/fathom/fathom.ts';
import { sendMetaEvent, updateMetaConsent } from '#lib/meta/pixel.ts';
import { usePlausible } from '#lib/plausible/plausible.ts';
import { sendTikTokEvent, updateTikTokConsent } from '#lib/tiktok/pixel.ts';
import { umami } from '#lib/umami/umami.ts';

test('the functions of the pixels do not fail during server-side rendering', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  updateMetaConsent('granted');
  updateTikTokConsent('granted');
  sendMetaEvent('track', 'Lead');
  sendTikTokEvent('track', 'Contact');
  expect(warn).toHaveBeenCalledTimes(2);
});

test('the functions for Plausible and Umami end during server-side rendering', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  warn.mockClear();
  await new Promise<unknown>((resolve) => usePlausible()('Signup', { callback: resolve }));
  await umami.track('signup');
  expect(warn).toHaveBeenCalledTimes(2);
});

test('the functions for Clarity and Fathom do nothing during server-side rendering', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  warn.mockClear();
  Clarity.init('made-up');
  Clarity.event('signup');
  load('MADEUP');
  await trackPageview();
  await trackEvent('signup');
  expect(isTrackingEnabled()).toBe(true);
  expect(warn).toHaveBeenCalledTimes(2);
});
