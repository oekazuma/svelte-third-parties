import { expect, test, vi } from 'vite-plus/test';
import { sendMetaEvent, updateMetaConsent } from '#lib/meta/pixel.ts';
import { sendTikTokEvent, updateTikTokConsent } from '#lib/tiktok/pixel.ts';

test('the functions of the pixels do not fail during server-side rendering', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  updateMetaConsent('granted');
  updateTikTokConsent('granted');
  sendMetaEvent('track', 'Lead');
  sendTikTokEvent('track', 'Contact');
  expect(warn).toHaveBeenCalledTimes(2);
});
