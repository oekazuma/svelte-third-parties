<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { FormProps } from './Form.svelte';

  export interface ModalButtonProps extends FormProps {
    children?: Snippet;
    /** The element that opens the form. Defaults to `button`. */
    as?: keyof HTMLElementTagNameMap;
    /** Attributes for the element that opens the form. */
    buttonProps?: HTMLAttributes<HTMLElement> & Record<string, unknown>;
    /** For the element that opens the form. The class must be in global CSS. */
    class?: string;
    /** For the element that opens the form. */
    style?: string;
    /** Closes the form after the visitor has sent it, with a number after so many milliseconds, but at least 500. */
    autoClose?: boolean | number;
    /** Lets the visitor go on with the same question after closing the form. */
    keepSession?: boolean;
    onClose?: () => void;
  }
</script>

<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { cssSize } from '../css-size.js';
  import CloseButton from './CloseButton.svelte';
  import Form, { type Theme } from './Form.svelte';

  interface Props extends ModalButtonProps {
    embedType: 'popup-blank' | 'popup-drawer';
    width: number | string;
    height: number | string;
    position?: 'left' | 'right';
  }

  let {
    children,
    as = 'button',
    buttonProps,
    class: className,
    style,
    autoClose = false,
    keepSession = false,
    onClose,
    onSubmit,
    embedType,
    width,
    height,
    position,
    ...options
  }: Props = $props();

  let form = $state.raw<Form>();
  let dialog = $state.raw<HTMLDialogElement>();
  let mounted = $state(false);
  let shown = $state(false);
  let used = $state(false);
  let theme = $state.raw<Theme>({});
  let timer: ReturnType<typeof setTimeout> | undefined;

  onMount(() => {
    mounted = true;
  });
  onDestroy(() => clearTimeout(timer));

  // The element stays in the page while it is closed, because only `close` gives the focus back
  $effect(() => {
    if (shown && !dialog?.open) dialog?.showModal();
    if (!shown) dialog?.close();
  });

  export function open() {
    shown = true;
    used = true;
  }

  export function close() {
    // Not only in `onclose`, which does nothing when the page opens the form again at once
    clearTimeout(timer);
    shown = false;
  }

  export function toggle() {
    if (shown) close();
    else open();
  }

  export function refresh() {
    form?.refresh();
  }

  export function focus() {
    form?.focus();
  }

  function onclose() {
    // The page has opened it again in the meantime
    if (dialog?.open) return;
    clearTimeout(timer);
    shown = false;
    onClose?.();
  }

  const attributes = $derived({
    'aria-haspopup': 'dialog' as const,
    ...(as === 'button' ? { type: 'button' } : { role: 'button', tabindex: 0 }),
    ...buttonProps,
    class: className,
    style,
    onclick(event: MouseEvent & { currentTarget: EventTarget & HTMLElement }) {
      buttonProps?.onclick?.(event);
      // The address of a link is for visitors without JavaScript
      if (as === 'a') event.preventDefault();
      open();
    },
    onkeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLElement }) {
      buttonProps?.onkeydown?.(event);
      if (as === 'button' || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      event.currentTarget.click();
    }
  });
</script>

<svelte:element this={as} {...attributes}>{@render children?.()}</svelte:element>

<!-- Not on the server, because a browser would move it out of a paragraph. -->
{#if mounted}
  <dialog
    bind:this={dialog}
    class="svelte-third-parties-typeform {position}"
    aria-label={options.iframeProps?.title ?? 'Typeform'}
    style:--width={cssSize(width)}
    style:--height={cssSize(height)}
    style:--theme-color={theme.color}
    {onclose}
  >
    {#if shown || (keepSession && used)}
      <CloseButton onclick={close} />
      <Form
        bind:this={form}
        {...options}
        {embedType}
        spinner
        onescape={close}
        ontheme={(value) => (theme = value)}
        onSubmit={(event) => {
          clearTimeout(timer);
          if (autoClose) timer = setTimeout(close, Math.max(Number(autoClose), 500));
          onSubmit?.(event);
        }}
      />
    {/if}
  </dialog>
{/if}

<style>
  :global(html:has(dialog.svelte-third-parties-typeform[open])) {
    overflow: hidden;
  }

  dialog {
    --color: #fff;
    --top: -34px;
    --right: 0;
    box-sizing: border-box;
    width: var(--width);
    min-width: 360px;
    max-width: 100%;
    height: var(--height);
    min-height: 360px;
    /* Leaves room for the close button */
    max-height: calc(100% - 68px);
    margin: auto;
    padding: 0;
    border: 0;
    background: none;
    overflow: visible;
  }

  dialog::backdrop {
    background: rgb(0 0 0 / 75%);
  }

  .left,
  .right {
    --top: 4px;
    min-width: 0;
    max-width: calc(100% - 32px);
    max-height: none;
    animation: slide 0.5s ease-in-out;
  }

  .right {
    --from: 100%;
    --radius: 8px 0 0 8px;
    --left: -28px;
    --right: auto;
    margin-right: 0;
  }

  .left {
    --from: -100%;
    --radius: 0 8px 8px 0;
    --right: -28px;
    margin-left: 0;
  }

  @keyframes slide {
    from {
      transform: translateX(var(--from));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .left,
    .right {
      animation: none;
    }
  }

  /* The least height and the close button need 428 pixels */
  @media (max-width: 480px), (max-height: 427px) {
    dialog,
    .left,
    .right {
      --color: var(--theme-color, #fff);
      --top: 6px;
      --right: 8px;
      --left: auto;
      --radius: 0;
      width: 100%;
      min-width: 0;
      max-width: none;
      height: 100%;
      min-height: 0;
      max-height: none;
    }
  }
</style>
