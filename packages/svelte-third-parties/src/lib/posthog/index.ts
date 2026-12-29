export { default as PostHogCaptureOnViewed } from './PostHogCaptureOnViewed.svelte';
export { default as PostHogFeature } from './PostHogFeature.svelte';
export { default as PostHogProvider } from './PostHogProvider.svelte';
export { posthog } from './client.js';
export { usePostHog } from './context.js';
export { captureFeatureInteraction, captureFeatureView } from './events.js';
export {
  useActiveFeatureFlags,
  useFeatureFlagEnabled,
  useFeatureFlagPayload,
  useFeatureFlagResult,
  useFeatureFlagVariantKey
} from './flags.svelte.js';
export type { PostHogCaptureOnViewedProps, PostHogFeatureProps, PostHogProviderProps } from './types.js';
