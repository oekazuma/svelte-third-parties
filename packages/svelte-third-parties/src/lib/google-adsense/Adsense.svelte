<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { waitFor, type LoadTrigger } from '../load-script.js';
  import { loadAdsense, type AdsenseApi } from './api.js';

  interface Props extends Omit<HTMLAttributes<HTMLModElement>, 'children' | 'slot'> {
    /** Your publisher ID with `ca-pub-` in front. */
    client: string;
    /** ID of the ad unit. It is not called `slot`, because Svelte keeps that name for itself. */
    adSlot: string;
    /** `auto`, `fluid`, or shapes such as `rectangle, horizontal`. Pass `""` for an ad with a fixed size. */
    format?: string;
    /** For example `in-article`. */
    layout?: string;
    /** The key of an in-feed ad. */
    layoutKey?: string;
    /** `true` lets the ad take the full width of a phone. */
    responsive?: boolean | 'true' | 'false';
    /** The `data-adtest` attribute. */
    adTest?: string;
    /** Takes the place of the ad when Google has none, and when the script is blocked. */
    fallback?: Snippet;
    /** Delays the script. The first component on the page that loads it decides. */
    trigger?: LoadTrigger;
    /** CSP nonce for the script element. */
    nonce?: string;
    /** Runs when the ad cannot be requested, for example because of a content blocker, but not when Google has none. */
    onError?: (error: Error) => void;
    class?: string;
  }

  let {
    client,
    adSlot,
    format = 'auto',
    layout,
    layoutKey,
    responsive = 'false',
    adTest,
    fallback,
    trigger,
    nonce,
    onError,
    class: className = '',
    ...rest
  }: Props = $props();

  let requested = $state(false);
  let empty = $state(false);

  function ad(element: HTMLElement) {
    // The page has taken the fallback away. Without the class, no other ad ends up in this element.
    if (empty) {
      requested = false;
      return;
    }

    let removed = false;
    let api: AdsenseApi;

    const sizes = new ResizeObserver(() => {
      if (!element.offsetWidth) return;
      sizes.disconnect();
      // Google changes the size, and Safari reports an error when that happens in the observer
      requestAnimationFrame(request);
    });
    const answers = new MutationObserver(() => {
      if (element.dataset.adStatus === 'unfilled') end();
    });

    function end(error?: Error) {
      answers.disconnect();
      empty = true;
      if (error) onError?.(error);
    }

    function request() {
      if (removed) return;
      // Google throws for an element without a width, and never fills it after that
      if (!element.offsetWidth) return sizes.observe(element);

      // The command takes the first element with this class, so an ad gets it only when it is its turn
      requested = true;
      element.classList.add('adsbygoogle');
      try {
        api.push({});
      } catch (error) {
        return end(error as Error);
      }
      // Some content blockers put a script in place that does nothing
      if (!element.dataset.adsbygoogleStatus) return end(new Error('svelte-third-parties: AdSense is blocked'));
      answers.observe(element, { attributeFilter: ['data-ad-status'] });
    }

    async function load() {
      try {
        api = await loadAdsense(client, nonce);
      } catch {
        if (!removed) end(new Error('svelte-third-parties: the script of AdSense did not load'));
        return;
      }
      // Not queued before, because Google throws outside of any call when the element has gone in the meantime
      request();
    }

    const cancel = trigger ? waitFor(trigger, load) : void load();
    return {
      destroy() {
        removed = true;
        cancel?.();
        sizes.disconnect();
        answers.disconnect();
      }
    };
  }
</script>

{#if empty && fallback}
  {@render fallback()}
{:else}
  <ins
    {...rest}
    use:ad
    class={className}
    class:adsbygoogle={requested}
    data-ad-client={client}
    data-ad-slot={adSlot}
    data-ad-format={format}
    data-ad-layout={layout}
    data-ad-layout-key={layoutKey}
    data-full-width-responsive={String(responsive)}
    data-adtest={adTest}
  ></ins>
{/if}

<style>
  /* `:where` lets a class of the page hide the ad or give it another size */
  :where(ins) {
    display: block;
  }
</style>
