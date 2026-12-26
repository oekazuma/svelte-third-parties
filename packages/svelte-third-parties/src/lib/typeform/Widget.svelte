<script lang="ts">
  import { onMount } from 'svelte';
  import { withSizes } from '../css-size.js';
  import CloseButton from './CloseButton.svelte';
  import Form, { type FormProps, type Theme } from './Form.svelte';

  interface Props extends FormProps {
    /** For the element around the form. The class must be in global CSS. */
    class?: string;
    /** For the element around the form, which is 500 pixels high unless you set a `height`. */
    style?: string;
    width?: number | string;
    height?: number | string;
    /** Follows the height of each question. `"300,600"` sets the least and the greatest height in pixels. */
    autoResize?: boolean | string;
    /** Covers the page with the form. */
    fullScreen?: boolean;
    /** Keeps the form in its place on phones, where it otherwise fills the screen after the start screen. */
    inlineOnMobile?: boolean;
    /** Loads the form only when the visitor comes near. Defaults to `true`. */
    lazy?: boolean;
    /** Moves the focus into the form when it is ready. */
    autoFocus?: boolean;
    /** Lets the visitor go on with the same question after closing the form on a phone. */
    keepSession?: boolean;
    /** The visitor has closed the form that fills the screen of a phone. */
    onClose?: () => void;
  }

  let {
    class: className = '',
    style,
    width,
    height,
    autoResize = false,
    fullScreen = false,
    inlineOnMobile = false,
    lazy = true,
    autoFocus = false,
    keepSession = false,
    forceTouch = false,
    onReady,
    onHeightChanged,
    onQuestionChanged,
    onClose,
    ...options
  }: Props = $props();

  let container: HTMLDivElement;
  let form = $state.raw<Form>();
  let dialog = $state.raw<HTMLDialogElement>();
  let mounted = $state(false);
  let onPhone = $state(false);
  let open = $state(false);
  let kept = $state(false);
  let theme = $state.raw<Theme>({});
  let questionHeight = $state<number>();

  const modal = $derived(!fullScreen && !inlineOnMobile && (forceTouch || onPhone));
  const resizes = $derived(!!autoResize && !fullScreen && !modal);

  onMount(() => {
    onPhone = /mobile|tablet|android/i.test(navigator.userAgent) && !(screen.width >= 1024 && screen.height >= 768);
    mounted = true;
  });

  $effect(() => {
    if (open && !dialog?.open) dialog?.showModal();
  });

  export function refresh() {
    form?.refresh();
  }

  export function focus() {
    form?.focus();
  }

  function onclose() {
    open = false;
    if (keepSession) kept = true;
    else refresh();
    onClose?.();
  }
</script>

{#snippet content()}
  <Form
    bind:this={form}
    {...options}
    embedType="embed-widget"
    parameters={{ 'typeform-embed-auto-resize': resizes, 'add-placeholder-ws': modal }}
    forceTouch={forceTouch || modal}
    {lazy}
    onstart={() => (open = modal)}
    ontheme={(value) => (theme = value)}
    onReady={(event) => {
      // Typeform's own library waits as long. Earlier the form is not on the screen yet.
      if (autoFocus) setTimeout(focus, 1000);
      onReady?.(event);
    }}
    onHeightChanged={(event) => {
      const [min = 0, max = Infinity] = typeof autoResize === 'string' ? autoResize.split(',').map(Number) : [];
      if (event.height) questionHeight = Math.min(Math.max(event.height, min), max);
      onHeightChanged?.(event);
    }}
    onQuestionChanged={(event) => {
      const { top, bottom } = container.getBoundingClientRect();
      // The form cannot scroll the page to a question that starts above the screen
      if (resizes && top < 0 && bottom > 0) {
        const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
        container.scrollIntoView({ block: 'start', behavior });
      }
      onQuestionChanged?.(event);
    }}
  />
{/snippet}

<div
  bind:this={container}
  class="widget {className}"
  class:svelte-third-parties-typeform-full={fullScreen}
  style={withSizes(style, { width, height: resizes ? (questionHeight ?? height) : height })}
>
  {#if mounted && modal}
    <!-- Always the same element around the form, because an iframe that moves loads again. The form comes first in it,
      because `showModal` gives the focus to the first element, and the visitor is in the form already. -->
    <dialog
      bind:this={dialog}
      class="svelte-third-parties-typeform"
      style:background-color={open ? theme.backgroundColor?.replace(/^rgba\((.+),[^,]+\)$/, 'rgb($1)') : undefined}
      style:--color={theme.color}
      aria-label={options.iframeProps?.title ?? 'Typeform'}
      {onclose}
      {...open ? {} : { role: 'group' }}
    >
      <div class="form" inert={kept && !open}>{@render content()}</div>
      {#if open}
        <CloseButton onclick={() => dialog?.close()} />
      {:else if kept}
        <button type="button" class="cover" aria-label="Open the form" onclick={() => (open = true)}></button>
      {/if}
    </dialog>
  {:else if mounted}
    {@render content()}
  {/if}
</div>

<style>
  :global(html:has(dialog.svelte-third-parties-typeform[open], .svelte-third-parties-typeform-full)) {
    overflow: hidden;
  }

  /* `:where` lets a class of the page set the size */
  :where(.widget) {
    position: relative;
    height: 500px;
  }

  .svelte-third-parties-typeform-full {
    --radius: 0;
    position: fixed;
    z-index: 10001;
    inset: 0;
    width: 100% !important;
    height: 100% !important;
  }

  dialog {
    display: block;
    position: relative;
    box-sizing: border-box;
    width: 100%;
    max-width: none;
    height: 100%;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    overflow: hidden;
  }

  dialog[open] {
    --radius: 0;
    position: fixed;
    inset: 0;
  }

  .form {
    height: 100%;
  }

  .cover {
    position: absolute;
    inset: 0;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }
</style>
