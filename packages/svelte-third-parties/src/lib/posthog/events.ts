import type { PostHog } from 'posthog-js';

export interface CaptureFeatureOptions {
  flag: string;
  posthog: PostHog;
  flagVariant?: string | boolean;
}

function captureFeature(
  event: '$feature_view' | '$feature_interaction',
  { flag, posthog, flagVariant }: CaptureFeatureOptions
): void {
  posthog.capture(event, {
    feature_flag: flag,
    ...(typeof flagVariant === 'string' && { feature_flag_variant: flagVariant }),
    $set: { [`${event}/${flag}`]: flagVariant ?? true }
  });
}

/** Reports that the visitor has seen what a feature flag shows. `PostHogFeature` does so by itself. */
export const captureFeatureView = (options: CaptureFeatureOptions): void => captureFeature('$feature_view', options);

/** Reports that the visitor has used what a feature flag shows. `PostHogFeature` does so by itself. */
export const captureFeatureInteraction = (options: CaptureFeatureOptions): void =>
  captureFeature('$feature_interaction', options);

/** Calls `callback` for each of the elements that comes onto the screen. `add` can be called again for the same one. */
export function watchView(options: IntersectionObserverInit | undefined, callback: (element: Element) => void) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) if (isIntersecting) callback(target);
    },
    { threshold: 0.1, ...options }
  );
  return { add: (element: Element) => observer.observe(element), stop: () => observer.disconnect() };
}
