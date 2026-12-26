<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { PopupProps } from './FormDialog.svelte';

  export interface ModalButtonProps extends PopupProps {
    children?: Snippet;
    /** The element that opens the form. Defaults to `button`. */
    as?: keyof HTMLElementTagNameMap;
    /** Attributes for the element that opens the form. */
    buttonProps?: HTMLAttributes<HTMLElement> & Record<string, unknown>;
    /** For the element that opens the form. The class must be in global CSS. */
    class?: string;
    /** For the element that opens the form. */
    style?: string;
  }
</script>

<script lang="ts">
  import FormDialog from './FormDialog.svelte';

  interface Props extends ModalButtonProps {
    embedType: 'popup-blank' | 'popup-drawer';
    place: 'center' | 'left' | 'right';
    width: number | string;
    height: number | string;
  }

  let { children, as = 'button', buttonProps, class: className, style, ...options }: Props = $props();

  let dialog: FormDialog;

  export const open = () => dialog.open();
  export const close = () => dialog.close();
  export const toggle = () => dialog.toggle();
  export const refresh = () => dialog.refresh();
  export const focus = () => dialog.focus();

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

<!-- A form that opens by itself needs no button -->
{#if children || !options.open}
  <svelte:element this={as} {...attributes}>{@render children?.()}</svelte:element>
{/if}

<FormDialog bind:this={dialog} {...options} />
