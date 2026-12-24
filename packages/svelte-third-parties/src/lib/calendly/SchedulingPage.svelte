<script lang="ts" module>
  import type { Component } from 'svelte';
  import type { CalendlyOptions } from './calendly-url.js';

  export interface SchedulingPageProps extends CalendlyOptions {
    /** Title of the iframe. Defaults to `Calendly Scheduling Page`. */
    iframeTitle?: string;
    /** Component to show until the booking page has loaded. */
    LoadingSpinner?: Component;
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { getCalendlyUrl, getPrefillPayload, type EmbedType } from './calendly-url.js';
  import { getEventName } from './events.js';

  interface Props extends SchedulingPageProps {
    embedType: EmbedType;
    /** The visitor pressed Escape in the booking page. Only popups report it. */
    onescape?: () => void;
  }

  let {
    url,
    prefill,
    pageSettings,
    utm,
    iframeTitle = 'Calendly Scheduling Page',
    LoadingSpinner,
    embedType,
    onescape
  }: Props = $props();

  let page = $state.raw<Pick<Location, 'host' | 'search'>>();
  let iframe = $state.raw<HTMLIFrameElement>();
  let loaded = $state.raw<EventTarget>();
  let shown = $state.raw<MessageEvent>();

  const src = $derived(page && getCalendlyUrl({ url, prefill, pageSettings, utm }, embedType, page));
  // As text, so that an equal object from a page that creates it anew does not count as a change
  const payload = $derived(JSON.stringify(getPrefillPayload(prefill)));

  onMount(() => {
    // A copy, because a navigation inside of the app must not load the booking page again
    page = { host: location.host, search: location.search };
  });

  $effect(() => {
    const target = iframe?.contentWindow;
    if (!payload || !target || shown?.source !== target) return;
    target.postMessage({ event: 'calendly.prefill', payload: JSON.parse(payload) }, shown.origin);
  });

  function onmessage(event: MessageEvent) {
    if (!iframe || event.source !== iframe.contentWindow) return;
    const name = getEventName(event);
    // Calendly ignores a prefill that comes earlier, also at the `load` event
    if (name === 'event_type_viewed') shown = event;
    if (name === 'close_popup') onescape?.();
  }
</script>

<svelte:window {onmessage} />

{#if !page || (src && (!loaded || iframe !== loaded))}
  <div class="spinner">
    {#if LoadingSpinner}
      <LoadingSpinner />
    {:else}
      <span></span><span></span><span></span>
    {/if}
  </div>
{/if}

<!-- A new iframe for another URL, because a new `src` would add an entry to the history. -->
{#key src}
  {#if src}
    <iframe
      bind:this={iframe}
      {src}
      title={iframeTitle}
      loading="lazy"
      onload={(event) => (loaded = event.currentTarget)}
    ></iframe>
  {/if}
{/key}

<style>
  iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
  }

  .spinner {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }

  span {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #ccc;
    animation: bounce 1.4s 0.32s ease-in-out infinite both;
  }

  span:nth-child(1) {
    animation-delay: 0s;
  }

  span:nth-child(2) {
    animation-delay: 0.16s;
  }

  @keyframes bounce {
    0%,
    80%,
    100% {
      transform: scale(0);
    }

    40% {
      transform: scale(1);
    }
  }
</style>
