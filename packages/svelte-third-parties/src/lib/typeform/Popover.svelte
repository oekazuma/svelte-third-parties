<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import FormDialog, { type PopupProps } from './FormDialog.svelte';
  import { getFormId } from './form-url.js';
  import Launcher, { type LauncherProps } from './Launcher.svelte';
  import { hideUnread, isUnread } from './unread.js';

  interface Props extends PopupProps, LauncherProps {
    /** Defaults to 400 pixels. */
    width?: number | string;
    /** Defaults to 580 pixels. */
    height?: number | string;
    /** Message beside the button, until the visitor opens the form or closes the message. */
    tooltip?: string | Snippet;
    /** Shows a dot on the button, and hides it for so many days after the visitor has opened the form. */
    notificationDays?: number;
  }

  let {
    width = 400,
    height = 580,
    buttonColor,
    customIcon,
    buttonProps,
    tooltip,
    notificationDays,
    ...options
  }: Props = $props();

  let dialog: FormDialog;
  let button = $state.raw<Launcher>();
  let shown = $state(false);
  let mounted = $state(false);
  let message = $state(true);
  let unread = $state(false);

  // Only in the browser, because the button needs JavaScript anyway, and its color would need inline styles in a CSP
  onMount(() => {
    mounted = true;
    unread = !!notificationDays && (!!options.enableSandbox || isUnread(getFormId(options.id)));
  });

  export const open = () => dialog.open();
  export const close = () => dialog.close();
  export const toggle = () => dialog.toggle();
  export const refresh = () => dialog.refresh();
  export const focus = () => dialog.focus();
</script>

{#if mounted}
  <Launcher
    bind:this={button}
    {buttonColor}
    {customIcon}
    buttonProps={{ 'aria-label': 'Open form', ...buttonProps }}
    shape="round"
    {shown}
    onclick={toggle}
  >
    {#if notificationDays && unread}<span class="dot"></span>{/if}
  </Launcher>
  {#if tooltip && message}
    <div class="tooltip">
      {#if typeof tooltip === 'function'}{@render tooltip()}{:else}{tooltip}{/if}
      <button type="button" aria-label="Hide the message" onclick={() => (message = false)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
      </button>
    </div>
  {/if}
{/if}
<FormDialog
  bind:this={dialog}
  {...options}
  {button}
  {width}
  {height}
  embedType="popup-popover"
  place="popover"
  ontoggle={(value) => {
    shown = value;
    if (!shown) return;
    message = false;
    unread = false;
    if (notificationDays && !options.enableSandbox) hideUnread(getFormId(options.id), notificationDays);
  }}
/>

<style>
  .dot {
    position: absolute;
    top: 0;
    right: 0;
    width: 8px;
    height: 8px;
    border: 2px solid #fff;
    border-radius: 50%;
    background: #fa6b05;
  }

  .tooltip {
    position: fixed;
    z-index: 10001;
    right: 94px;
    bottom: 33px;
    max-width: 240px;
    padding: 10px 34px 10px 12px;
    border-radius: 8px;
    background: #fff;
    box-shadow:
      0 2px 4px rgb(0 0 0 / 8%),
      0 2px 12px rgb(0 0 0 / 16%);
    color: #1f1f1f;
    font:
      14px / 22px Helvetica,
      Arial,
      sans-serif;
    overflow-wrap: anywhere;
  }

  .tooltip::before {
    content: '';
    position: absolute;
    right: -5px;
    bottom: 15px;
    width: 12px;
    height: 12px;
    background: #fff;
    transform: rotate(45deg);
  }

  button {
    position: absolute;
    top: 9px;
    right: 5px;
    width: 24px;
    height: 24px;
    padding: 2px;
    border: 0;
    background: none;
    color: #6b6b6b;
    cursor: pointer;
  }

  svg {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }

  @media (max-width: 480px) {
    .tooltip {
      right: 66px;
      bottom: 8px;
      font-size: 12px;
    }
  }
</style>
