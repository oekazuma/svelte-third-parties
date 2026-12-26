<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { cssSize, withSizes } from '../css-size.js';
  import FormDialog, { type PopupProps } from './FormDialog.svelte';
  import Launcher, { type LauncherProps } from './Launcher.svelte';

  interface Props extends PopupProps, LauncherProps {
    /** Defaults to 400 pixels. */
    width?: number | string;
    /** Defaults to 580 pixels. */
    height?: number | string;
    /** Defaults to `Launch me`. */
    buttonText?: string | Snippet;
    /** Defaults to black or white, whichever is easier to read on `buttonColor`. */
    buttonTextColor?: string;
    buttonTextSize?: number | string;
    /** Defaults to 48 pixels. */
    buttonWidth?: number | string;
    /** Defaults to the height of the text. */
    buttonHeight?: number | string;
    /** Where the button is at the form. Defaults to `center`. */
    buttonAlign?: 'top' | 'center' | 'bottom';
    /** Distance between the form and the top of the window. The form is in the middle by default. */
    top?: number | string;
    /** Distance between the form and the bottom of the window, without `top`. */
    bottom?: number | string;
  }

  let {
    width = 400,
    height = 580,
    buttonColor,
    customIcon,
    buttonProps,
    buttonText = 'Launch me',
    buttonTextColor,
    buttonTextSize,
    buttonWidth,
    buttonHeight,
    buttonAlign = 'center',
    top,
    bottom,
    ...options
  }: Props = $props();

  let dialog: FormDialog;
  let button = $state.raw<Launcher>();
  let shown = $state(false);
  let mounted = $state(false);

  onMount(() => {
    mounted = true;
  });

  const distance = $derived(cssSize(top ?? bottom));
  const sizes = $derived({
    height,
    '--button-width': buttonWidth,
    '--button-height': buttonHeight,
    '--text-size': buttonTextSize,
    top: top ?? (distance && 'auto'),
    bottom: top === undefined ? bottom : 'auto',
    'max-height': distance && `calc(100% - ${distance})`
  });

  export const open = () => dialog.open();
  export const close = () => dialog.close();
  export const toggle = () => dialog.toggle();
  export const refresh = () => dialog.refresh();
  export const focus = () => dialog.focus();
</script>

<!-- Only in the browser, because the button needs JavaScript anyway, and its color would need inline styles in a CSP.
  A `span`, because a `div` would end a paragraph around it. -->
<span class="sidetab {buttonAlign}" class:shown style={mounted ? withSizes(undefined, sizes) : undefined}>
  {#if mounted}
    <Launcher
      bind:this={button}
      {buttonColor}
      {customIcon}
      {buttonProps}
      textColor={buttonTextColor}
      shape="tab"
      {shown}
      onclick={toggle}
    >
      <span class="text">
        {#if typeof buttonText === 'function'}{@render buttonText()}{:else}{buttonText}{/if}
      </span>
    </Launcher>
  {/if}
  <FormDialog
    bind:this={dialog}
    {...options}
    {button}
    {width}
    {height}
    embedType="popup-side-panel"
    place="tab"
    ontoggle={(value) => (shown = value)}
  />
</span>

<style>
  .sidetab {
    position: fixed;
    z-index: 10001;
    top: 0;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    max-width: 100%;
    max-height: 100%;
    margin: auto 0;
    /* It is as high as the form, also while only the button is there */
    pointer-events: none;
  }

  .sidetab > :global(*) {
    pointer-events: auto;
  }

  .top {
    align-items: flex-start;
  }

  .bottom {
    align-items: flex-end;
  }

  .shown {
    animation: slide 0.4s ease-out;
  }

  .text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    writing-mode: vertical-rl;
    transform: rotate(180deg);
  }

  @keyframes slide {
    from {
      transform: translateX(calc(100% - var(--button-width, 48px)));
    }
  }

  @media (max-width: 480px), (max-height: 427px), (prefers-reduced-motion: reduce) {
    .shown {
      animation: none;
    }
  }
</style>
