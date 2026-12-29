import type { PostHog, PostHogConfig } from 'posthog-js';
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { LoadTrigger } from '../load-script.js';

interface WithKey {
  /** The project token. */
  apiKey: string;
  /** The [options](https://posthog.com/docs/libraries/js/config) of PostHog. A change calls `set_config`. */
  options?: Partial<PostHogConfig>;
  client?: undefined;
  /** Delays the loading of PostHog: `idle` until the page has loaded and the browser is idle, `interaction` until the visitor uses the page. */
  trigger?: LoadTrigger;
}

interface WithClient {
  /** A client that the page has started itself, in place of `apiKey`. */
  client: PostHog;
  apiKey?: undefined;
  options?: undefined;
  trigger?: undefined;
}

export type PostHogProviderProps = (WithKey | WithClient) & { children?: Snippet };

type DivAttributes = Omit<HTMLAttributes<HTMLDivElement>, 'children'>;

export interface PostHogFeatureProps extends DivAttributes {
  /** The name of the feature flag. */
  flag: string;
  /** Shows the content only for this variant. Without it every value except for `false` does. */
  match?: string | boolean;
  /** The content. It gets the payload of the flag. */
  // oxlint-disable-next-line typescript/no-explicit-any
  children?: Snippet<[any]>;
  /** What appears instead, also until the flags have arrived. */
  fallback?: Snippet;
  visibilityObserverOptions?: IntersectionObserverInit;
  /** Reports the first click as `$feature_interaction`. Defaults to `true`. */
  trackInteraction?: boolean;
  /** Reports as `$feature_view` when the content is on the screen for the first time. Defaults to `true`. */
  trackView?: boolean;
}

export interface PostHogCaptureOnViewedProps extends DivAttributes {
  /** Is in the event as `element_name`. */
  name?: string;
  /** More properties for the event. */
  // oxlint-disable-next-line typescript/no-explicit-any
  properties?: Record<string, any>;
  observerOptions?: IntersectionObserverInit;
  /** Reports each child element for itself, with its position as `child_index`. */
  trackAllChildren?: boolean;
  children?: Snippet;
}
