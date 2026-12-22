<script lang="ts">
  import { untrack } from 'svelte';
  import type { HTMLScriptAttributes } from 'svelte/elements';
  import { addScript, findScript, reported, waitFor, whenLoaded, type LoadTrigger } from '../load-script.js';

  interface Props extends Omit<HTMLScriptAttributes, 'src' | 'children' | 'onload' | 'onerror'> {
    /** URL of the script. A page loads it once, also when several components use it. */
    src: string;
    /** Delays the script. By default it loads during hydration. */
    trigger?: LoadTrigger;
    /** The name that `next/script` has for the time to load. `lazyOnload` is the same as `trigger="idle"`. */
    strategy?: 'afterInteractive' | 'lazyOnload';
    /** Runs once, when the script has loaded. */
    onLoad?: (event: Event) => void;
    /** Runs when the script has loaded, and again each time the component is mounted after that. */
    onReady?: () => void;
    /** Runs when the script fails to load. The next component that uses it tries again. */
    onError?: (event: Event) => void;
  }

  let {
    src,
    strategy,
    trigger = strategy === 'lazyOnload' ? 'idle' : undefined,
    onLoad,
    onReady,
    onError,
    ...attributes
  }: Props = $props();

  $effect(() => {
    const url = new URL(src, document.baseURI);
    return untrack(() => {
      let removed = false;

      const load = () => {
        const script = findScript(url) ?? addScript(url, attributes);
        const wasReported = reported.has(script);
        whenLoaded(script).then(
          (event) => {
            reported.add(script);
            if (!wasReported) onLoad?.(event);
            if (!removed) onReady?.();
          },
          (event: Event) => {
            script.remove();
            onError?.(event);
          }
        );
      };

      const cancel = trigger && !findScript(url) ? waitFor(trigger, load) : load();
      return () => {
        removed = true;
        cancel?.();
      };
    });
  });
</script>
