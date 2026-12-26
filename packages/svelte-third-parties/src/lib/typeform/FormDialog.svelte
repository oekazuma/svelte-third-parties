<script lang="ts" module>
  import type { Opening } from './automatic-opening.js';
  import type { FormProps } from './Form.svelte';

  export interface PopupProps extends FormProps {
    /** Closes the form after the visitor has sent it, with a number after so many milliseconds, but at least 500. */
    autoClose?: boolean | number;
    /** Lets the visitor go on with the same question after closing the form. */
    keepSession?: boolean;
    onClose?: () => void;
    /** Opens the form by itself: at once, when the mouse leaves the page at the top, after scrolling or after a time. */
    open?: Opening;
    /** For `exit` pixels from the top of the window, for `scroll` percent of the page, for `time` milliseconds. */
    openValue?: number;
    /** Keeps the form from opening by itself after the visitor has closed it once. Sets a cookie. */
    preventReopenOnClose?: boolean;
    /** Keeps the form from opening by itself while another one is open: any, or one with the same ID. */
    respectOpenModals?: 'all' | 'same';
  }
</script>

<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { cssSize } from '../css-size.js';
  import { openForms, openItself, rememberClosed, wasClosed } from './automatic-opening.js';
  import CloseButton from './CloseButton.svelte';
  import Form, { type Theme } from './Form.svelte';
  import { getFormId, type EmbedType } from './form-url.js';

  interface Props extends PopupProps {
    embedType: Exclude<EmbedType, 'embed-widget'>;
    /** `popover` and `tab` are beside the page, which stays usable. */
    place: 'center' | 'left' | 'right' | 'popover' | 'tab';
    width: number | string;
    height: number | string;
    /** Gets the focus back from a form beside the page. */
    button?: { focus(options?: FocusOptions): void };
    /** Not a binding, because Svelte before 5.26 can fail on the server when a component binds to another one. */
    ontoggle?: (shown: boolean) => void;
  }

  let {
    embedType,
    place,
    width,
    height,
    button,
    ontoggle,
    autoClose = false,
    keepSession = false,
    onClose,
    onSubmit,
    open: opening,
    openValue,
    preventReopenOnClose = false,
    respectOpenModals,
    ...options
  }: Props = $props();

  let form = $state.raw<Form>();
  let dialog = $state.raw<HTMLDialogElement>();
  let mounted = $state(false);
  let shown = $state(false);
  let small = $state(false);
  let used = $state(false);
  let quiet = $state(false);
  let theme = $state.raw<Theme>({});
  let timer: ReturnType<typeof setTimeout> | undefined;

  const beside = $derived((place === 'popover' || place === 'tab') && !small);
  const formId = $derived(getFormId(options.id));
  const getId = () => formId;
  const present = $derived(shown || (keepSession && used));

  onMount(() => {
    // The same as in the styles below
    const query = matchMedia('(max-width: 480px), (max-height: 427px)');
    const update = () => (small = query.matches);
    update();
    query.addEventListener('change', update);
    mounted = true;
    return () => {
      query.removeEventListener('change', update);
      openForms.delete(getId);
    };
  });

  // Another form in the same popup must not close because the one before it was sent
  $effect(() => {
    void formId;
    return () => clearTimeout(timer);
  });

  // The element stays in the page while it is closed, because only `close` gives the focus back
  $effect(() => {
    if (!dialog) return;
    dialog.close();
    if (!shown) return;
    // Not `show()`, which would take the focus from the page
    if (beside) dialog.open = true;
    else dialog.showModal();
  });

  // As values, because a page that spreads new props with the same values must not start the time again
  const when = $derived(opening);
  const value = $derived(openValue);
  $effect(() => {
    if (!mounted || used || !when) return;
    return openItself(when, value, () =>
      untrack(() => {
        if (preventReopenOnClose && wasClosed(formId)) return;
        if (respectOpenModals === 'all' && openForms.size) return;
        if (respectOpenModals === 'same' && [...openForms].some((other) => other() === formId)) return;
        show(true);
      })
    );
  });

  function show(byItself: boolean) {
    // Another address would load a form again that is there
    if (!present) {
      quiet = byItself && beside;
      theme = {};
    }
    shown = true;
    used = true;
    openForms.add(getId);
    ontoggle?.(true);
  }

  export function open() {
    show(false);
  }

  export function close() {
    clearTimeout(timer);
    if (!shown) return;
    const inside = dialog?.contains(document.activeElement);
    shown = false;
    ontoggle?.(false);
    openForms.delete(getId);
    dialog?.close();
    // A form that has filled the screen from the start gives the focus back itself, also to another button of the page
    const { activeElement, body } = document;
    if (inside && (activeElement === body || dialog?.contains(activeElement))) button?.focus({ preventScroll: true });
    if (preventReopenOnClose) rememberClosed(formId);
    onClose?.();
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

  function onkeydown({ key, target, isComposing, defaultPrevented }: KeyboardEvent) {
    if (key !== 'Escape' || !beside || !shown || isComposing || defaultPrevented) return;
    // Another dialog of the page closes with the same key
    const around = (target as Element).closest?.('dialog, [role="dialog"]');
    if (!around || around === dialog) close();
  }
</script>

<svelte:window {onkeydown} />

<!-- Not on the server, because a browser would move it out of a paragraph. -->
{#if mounted}
  <dialog
    bind:this={dialog}
    class="{place} {beside ? 'beside' : 'svelte-third-parties-typeform'}"
    class:empty={!theme.backgroundColor}
    aria-label={options.iframeProps?.title ?? 'Typeform'}
    style:--width={cssSize(width)}
    style:--height={cssSize(height)}
    style:--theme-color={theme.color}
    onclose={() => {
      // Otherwise the page has opened it again in the meantime, or the window has another size
      if (!dialog?.open) close();
    }}
  >
    {#if present}
      {#if !beside}<CloseButton onclick={close} />{/if}
      <Form
        bind:this={form}
        {...options}
        {embedType}
        parameters={quiet ? { 'disable-auto-focus': true } : undefined}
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

  .beside {
    min-width: 0;
    min-height: 0;
    margin: 0;
    border-radius: var(--radius, 8px);
    box-shadow:
      0 2px 4px rgb(0 0 0 / 8%),
      0 2px 12px rgb(0 0 0 / 16%);
  }

  .beside.empty {
    background: #fff;
  }

  .popover.beside {
    position: fixed;
    z-index: 10001;
    inset: auto 16px 96px auto;
    max-width: calc(100% - 32px);
    max-height: calc(100% - 112px);
  }

  .tab.beside {
    --radius: 8px 0 0 8px;
    position: relative;
    height: 100%;
    max-height: none;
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
