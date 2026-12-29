---
'svelte-third-parties': minor
---

Add `svelte-third-parties/posthog`. `PostHogProvider` loads `posthog-js` after the page is there, and `posthog` has all of its functions, which wait until it has loaded. `useFeatureFlagEnabled` and the other functions for feature flags, `PostHogFeature` and `PostHogCaptureOnViewed` have the names and props of `@posthog/react`. `posthog-js` is an optional peer dependency.
