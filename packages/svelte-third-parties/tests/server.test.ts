import { expect, test, vi } from 'vite-plus/test';
import { Clarity } from '#lib/clarity/clarity.ts';
import { isTrackingEnabled, load, trackEvent, trackPageview } from '#lib/fathom/fathom.ts';
import { push, pushTagManager, sendEvent, trackPageView } from '#lib/matomo/matomo.ts';
import { sendMetaEvent, updateMetaConsent } from '#lib/meta/pixel.ts';
import { mixpanel } from '#lib/mixpanel/client.ts';
import { usePlausible } from '#lib/plausible/plausible.ts';
import { posthog } from '#lib/posthog/client.ts';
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

test('the functions of Matomo do nothing during server-side rendering', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  warn.mockClear();
  push(['setUserId', '42']);
  sendEvent({ category: 'Page', action: 'Early' });
  trackPageView();
  pushTagManager({ event: 'early' });
  expect(warn).not.toHaveBeenCalled();
});

test('the functions of PostHog do nothing during server-side rendering', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  warn.mockClear();
  const { capture } = posthog;
  expect(capture('Signup')).toBeUndefined();
  expect(posthog.people.set({ plan: 'pro' })).toBeUndefined();
  expect(posthog.isFeatureEnabled('beta')).toBeUndefined();
  posthog.onFeatureFlags(() => {})();
  posthog.featureFlags.onFeatureFlags(() => {})();
  expect(posthog.__loaded).toBe(false);
  expect(warn).not.toHaveBeenCalled();
});

test('the functions of Mixpanel do nothing during server-side rendering, and its flags have their fallback', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  warn.mockClear();
  const { track } = mixpanel;
  expect(track('Signup')).toBeUndefined();
  expect(mixpanel.people.set({ plan: 'pro' })).toBeUndefined();
  expect(mixpanel.get_group('company', 'acme').set({ seats: 5 })).toBeUndefined();
  expect(mixpanel.flags.get_variant_value_sync('color', 'control')).toBe('control');
  expect(mixpanel.flags.is_enabled_sync('beta')).toBe(false);
  expect(await mixpanel.flags.get_variant_value('color', 'control')).toBe('control');
  expect(await mixpanel.flags.get_all_variants()).toEqual(new Map());
  expect(await mixpanel.flags.update_context({ company: 'acme' }, { replace: true })).toBeUndefined();
  expect(warn).not.toHaveBeenCalled();
});
