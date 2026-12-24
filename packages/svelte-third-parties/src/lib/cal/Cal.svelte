<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { whenNear } from '../load-script.js';
  import { loadCal, takeNamespace, useNamespace, type CalApi, type CalOptions } from './api.js';
  import type { CalConfig, CalEvent, CalUi, EmbedEvent } from './types.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, CalOptions {
    /** The part of the link after `cal.com/`, for example `rick/30min`. */
    calLink: string;
    /** Origin of a Cal.com of your own. */
    calOrigin?: string;
    /** Name for `getCalApi({ namespace })`. */
    namespace?: string;
    /** Look of the booking page, and what it fills in. A change loads the booking page again. */
    config?: CalConfig;
    initConfig?: { debug?: boolean; uiDebug?: boolean };
    /** The `ui` instruction of Cal.com. A change applies to the open booking page. */
    ui?: CalUi;
    /** Runs with the events of its namespace, those of popups included. */
    onEvent?: (event: CalEvent) => void;
    /** Runs when the script fails to load. */
    onError?: (error: Error) => void;
    class?: string;
  }

  let {
    calLink,
    calOrigin,
    namespace = '',
    config,
    initConfig,
    embedJsUrl,
    nonce,
    ui,
    onEvent,
    onError,
    class: className = '',
    ...rest
  }: Props = $props();

  let element: HTMLElement;
  let cal = $state.raw<Awaited<ReturnType<typeof loadCal>>>();
  /** The booking page that takes `ui` now. Cal.com keeps what it gets before that for each later one of the namespace. */
  let page = $state.raw<{ api: CalApi }>();

  // As text, because all props count as changed when the page spreads a new object with the same values
  const options = $derived(JSON.stringify({ calLink, calOrigin, namespace, config }));

  onMount(() => {
    let removed = false;
    const stop = whenNear(element, () => {
      loadCal({ embedJsUrl, nonce }).then(
        (result) => {
          if (!removed) cal = result;
        },
        (error: Error) => {
          if (!removed) onError?.(error);
        }
      );
    });
    return () => {
      removed = true;
      stop();
    };
  });

  $effect(() => {
    if (!cal) return;
    const { calLink, calOrigin, namespace, config } = JSON.parse(options);
    const global = cal;

    return untrack(() => {
      const { name, release } = takeNamespace(namespace);
      // Cal.com keeps the origin of a namespace, which can come from a component that is gone
      const origin = calOrigin ?? (embedJsUrl ? undefined : 'https://app.cal.com');
      const api = useNamespace(global, name, { ...initConfig, origin });
      const all = {
        action: '*' as const,
        callback: ({ detail }: EmbedEvent) => {
          if ((detail.type as string) === '__iframeReady') page = { api };
          if (!detail.type.startsWith('__')) onEvent?.(detail);
        }
      };
      api('on', all);
      api('inline', { elementOrSelector: element, calLink, config });

      return () => {
        page = undefined;
        api('off', all);
        // eslint-disable-next-line svelte/no-dom-manipulating
        element.replaceChildren();
        release();
      };
    });
  });

  $effect(() => {
    if (page && ui) page.api('ui', $state.snapshot(ui) as CalUi);
  });
</script>

<div bind:this={element} {...rest} class="booking {className}"></div>

<style>
  /* About the height of a booking page on a wide screen. `:where` lets a class of the page set the size. */
  :where(.booking) {
    min-height: 570px;
  }
</style>
