<script lang="ts">
  import { usePostHog } from './context.js';
  import { captureFeatureInteraction, captureFeatureView, watchView } from './events.js';
  import { useFeatureFlagPayload, useFeatureFlagVariantKey } from './flags.svelte.js';
  import type { PostHogFeatureProps } from './types.js';

  let {
    flag,
    match,
    children,
    fallback,
    visibilityObserverOptions,
    trackInteraction = true,
    trackView = true,
    ...rest
  }: PostHogFeatureProps = $props();

  const posthog = usePostHog();
  const payload = useFeatureFlagPayload(() => flag);
  const variant = useFeatureFlagVariantKey(() => flag);
  const shown = $derived(
    variant.current !== undefined && (match === undefined ? variant.current !== false : variant.current === match)
  );

  let element = $state<HTMLDivElement>();
  // The flags that have been reported. The effect runs again for each new object in the props.
  const viewed: string[] = [];
  const used: string[] = [];

  $effect(() => {
    if (!element) return;
    const options = { flag, posthog, flagVariant: variant.current };
    const view = watchView(visibilityObserverOptions, () => {
      if (viewed.includes(options.flag)) return;
      viewed.push(options.flag);
      captureFeatureView(options);
    });
    if (trackView) view.add(element);

    const controller = new AbortController();
    const report = () => {
      if (used.includes(options.flag)) return;
      used.push(options.flag);
      captureFeatureInteraction(options);
    };
    if (trackInteraction) {
      // Not `onclick`, which belongs to the page
      element.addEventListener('click', report, { capture: true, signal: controller.signal });
    }
    return () => {
      view.stop();
      controller.abort();
    };
  });
</script>

{#if shown}
  <div bind:this={element} {...rest}>{@render children?.(payload.current)}</div>
{:else}
  {@render fallback?.()}
{/if}
