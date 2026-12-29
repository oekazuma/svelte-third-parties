<script lang="ts">
  import { usePostHog } from './context.js';
  import { watchView } from './events.js';
  import type { PostHogCaptureOnViewedProps } from './types.js';

  let { name, properties, observerOptions, trackAllChildren, children, ...rest }: PostHogCaptureOnViewedProps =
    $props();

  const posthog = usePostHog();
  const seen = new WeakSet<Element>();

  let element = $state<HTMLDivElement>();

  $effect(() => {
    if (!element) return;
    const parent = element;
    const view = watchView(observerOptions, (target) => {
      if (seen.has(target)) return;
      seen.add(target);
      posthog.capture('$element_viewed', {
        element_name: name,
        ...(trackAllChildren && { child_index: [...parent.children].indexOf(target) }),
        ...properties
      });
    });
    if (!trackAllChildren) {
      view.add(parent);
      return view.stop;
    }

    // A list can grow later
    const addAll = () => [...parent.children].forEach(view.add);
    const changes = new MutationObserver(addAll);
    changes.observe(parent, { childList: true });
    addAll();
    return () => {
      changes.disconnect();
      view.stop();
    };
  });
</script>

<div bind:this={element} {...rest}>{@render children?.()}</div>
