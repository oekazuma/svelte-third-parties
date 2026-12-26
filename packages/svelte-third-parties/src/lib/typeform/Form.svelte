<script lang="ts" module>
  import type { HTMLIframeAttributes } from 'svelte/elements';
  import type { FormUrlOptions } from './form-url.js';

  export interface FormProps extends FormUrlOptions {
    /** Attributes for the iframe, such as `title`, which defaults to `Typeform`. */
    iframeProps?: HTMLIframeAttributes;
    onReady?: (event: { formId: string; isClosed: boolean }) => void;
    /** The visitor has given the first answer. */
    onStarted?: (event: { formId: string; responseId: string }) => void;
    onSubmit?: (event: { formId: string; responseId: string }) => void;
    onQuestionChanged?: (event: { formId: string; ref: string }) => void;
    onHeightChanged?: (event: { formId: string; ref: string; height: number }) => void;
    /** Takes over the button of the last screen, which then opens nothing itself. */
    onEndingButtonClick?: (event: { formId: string; ref?: string }) => void;
    /** The visitor has answered as often as the form allows. */
    onDuplicateDetected?: (event: { formId: string }) => void;
  }

  export interface Theme {
    backgroundColor?: string;
    color?: string;
  }
</script>

<script lang="ts">
  import { EMBED_ID, FORM_ORIGINS, getFormUrl, getPageInfo, type EmbedType } from './form-url.js';

  // Only for the browser, because it reads the page around it
  interface Props extends FormProps {
    embedType: EmbedType;
    /** More parameters for the URL. */
    parameters?: Record<string, boolean>;
    lazy?: boolean;
    spinner?: boolean;
    /** The visitor pressed Escape in the form. Only popups report it. */
    onescape?: () => void;
    /** The visitor left the start screen, which only phones show. */
    onstart?: () => void;
    ontheme?: (theme: Theme) => void;
  }

  let {
    embedType,
    parameters,
    lazy = false,
    spinner = false,
    iframeProps,
    onReady,
    onStarted,
    onSubmit,
    onQuestionChanged,
    onHeightChanged,
    onEndingButtonClick,
    onDuplicateDetected,
    onescape,
    onstart,
    ontheme,
    ...options
  }: Props = $props();

  // A copy, because a navigation inside of the app must not load the form again
  const page = getPageInfo();

  let iframe = $state.raw<HTMLIFrameElement>();
  let loaded = $state.raw<EventTarget>();
  let version = $state(0);
  let redirected = $state<string>();

  const formUrl = $derived(
    getFormUrl(options, embedType, page, {
      ...parameters,
      'typeform-embed-handle-ending-button-click': !!onEndingButtonClick
    })
  );
  const src = $derived(redirected ?? formUrl);

  $effect.pre(() => {
    void formUrl;
    redirected = undefined;
  });

  /** Loads the form again, also when a redirect has put another page in its place. */
  export function refresh() {
    redirected = undefined;
    version++;
  }

  export function focus() {
    // The message alone moves the focus only to a text field
    iframe?.focus({ preventScroll: true });
    // To any origin, because the form can have moved. The message says nothing about the page.
    iframe?.contentWindow?.postMessage('embed-focus', '*');
  }

  function redirect(url: string, target?: string) {
    // The form decides about the address, and a `javascript:` URL would run in the page
    if (!/^https?:\/\//i.test(url)) {
      console.error(`svelte-third-parties: the form redirects to "${url}", which is no http or https URL`);
    } else if (target === '_self') {
      redirected = url;
      version++;
    } else if (target === '_blank') {
      window.open(url, '_blank', 'noopener');
    } else if (target === '_top') {
      window.open(url, '_top');
    } else {
      location.href = url;
    }
  }

  function shareGaClient(form: Window, origin: string) {
    const { gtag, dataLayer = [] } = window as { gtag?: (...command: unknown[]) => void; dataLayer?: unknown[][] };
    const { shareGaInstance } = options;
    const id =
      typeof shareGaInstance === 'string'
        ? shareGaInstance
        : Array.from(dataLayer).find((entry) => entry?.[0] === 'config')?.[1];
    if (!id) return;
    gtag?.('get', id, 'client_id', (gaClientId: string) =>
      form.postMessage({ type: 'ga-client-id', data: { embedId: EMBED_ID, gaClientId } }, origin)
    );
  }

  function onmessage({ source, origin, data: message }: MessageEvent) {
    const form = iframe?.contentWindow;
    if (!form || source !== form || !formUrl || !message) return;
    // Not the origin of `src`, because a redirect can show another site here. Typeform sends the visitors of a former
    // address to its own.
    if (origin !== new URL(formUrl).origin && !FORM_ORIGINS.includes(origin)) return;
    const { type, ...data } = message;
    delete data.embedId;
    switch (type) {
      case 'form-theme':
        return ontheme?.(data.theme ?? {});
      case 'form-ready':
        if (options.shareGaInstance) shareGaClient(form, origin);
        return onReady?.(data);
      case 'form-started':
        return onStarted?.(data);
      case 'form-submit':
        return onSubmit?.(data);
      case 'form-screen-changed':
        return onQuestionChanged?.(data);
      case 'form-height-changed':
        return onHeightChanged?.(data);
      case 'thank-you-screen-button-click':
        return onEndingButtonClick?.(data);
      case 'duplicate-detected':
        return onDuplicateDetected?.(data);
      case 'welcome-screen-hidden':
        return onstart?.();
      case 'form-close':
        return onescape?.();
      case 'redirect-after-submit':
      case 'thank-you-screen-redirect':
        return redirect(String(data.url), options.redirectTarget ?? data.target);
    }
  }
</script>

<svelte:window {onmessage} />

{#if spinner && src && (!loaded || loaded !== iframe)}
  <div class="spinner"></div>
{/if}

<!-- A new iframe for another URL, because a new `src` would add an entry to the history. -->
{#key `${version} ${src}`}
  {#if src}
    <iframe
      title="Typeform"
      allow="microphone; camera"
      loading={lazy ? 'lazy' : undefined}
      {...iframeProps}
      bind:this={iframe}
      {src}
      onload={(event) => {
        loaded = event.currentTarget;
        iframeProps?.onload?.(event);
      }}
    ></iframe>
  {/if}
{/key}

<style>
  iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: var(--radius, 8px);
  }

  .spinner {
    position: absolute;
    top: calc(50% - 20px);
    left: calc(50% - 20px);
    box-sizing: border-box;
    width: 40px;
    height: 40px;
    border: 3px solid #aaa;
    border-top-color: #fff;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    pointer-events: none;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
