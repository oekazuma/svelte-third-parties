<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export interface LauncherProps {
    /** Color of the button. Defaults to `#3a7685`. */
    buttonColor?: string;
    /** In place of the speech bubble: the address of an image, a short text such as an emoji, or a snippet. */
    customIcon?: string | Snippet;
    /** Attributes for the button. */
    buttonProps?: HTMLButtonAttributes;
  }
</script>

<script lang="ts">
  interface Props extends LauncherProps {
    children?: Snippet;
    textColor?: string;
    shape: 'round' | 'tab';
    /** The form is open. */
    shown: boolean;
    onclick: () => void;
  }

  let { children, buttonColor, textColor, customIcon, buttonProps, shape, shown, onclick }: Props = $props();

  let element: HTMLElement;

  export const focus = (options?: FocusOptions) => element.focus(options);
</script>

<button
  type="button"
  {...buttonProps}
  bind:this={element}
  class="{shape} {buttonProps?.class ?? ''}"
  style:--button={buttonColor}
  style:--text={textColor}
  aria-expanded={shown}
  onclick={(event) => {
    buttonProps?.onclick?.(event);
    onclick();
  }}
>
  <span class="icon">
    {#if shown}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" /></svg>
    {:else if typeof customIcon === 'function'}
      {@render customIcon()}
    {:else if customIcon && /^(https?:|data:|\.{0,2}\/)/.test(customIcon)}
      <img src={customIcon} alt="" />
    {:else if customIcon}
      {customIcon}
    {:else}
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 4h18v14h-8l-6 4v-4H3zM7.5 11h0M12 11h0M16.5 11h0" />
      </svg>
    {/if}
  </span>
  {@render children?.()}
</button>

<style>
  button {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    background: var(--button, #3a7685);
    box-shadow:
      0 2px 4px rgb(0 0 0 / 8%),
      0 2px 12px rgb(0 0 0 / 16%);
    color: var(--text, #fff);
    font:
      18px / 1.2 Helvetica,
      Arial,
      sans-serif;
    cursor: pointer;
  }

  /* Black on light colors, by the brightness that Typeform uses */
  @supports (color: rgb(from red calc(150 - r) g b)) {
    button {
      --contrast: calc((150 - r * 0.299 - g * 0.587 - b * 0.114) * 999);
      color: var(--text, rgb(from var(--button, #3a7685) var(--contrast) var(--contrast) var(--contrast)));
    }
  }

  button:focus-visible {
    outline: 2px solid #fff;
    box-shadow: 0 0 0 4px #1f1f1f;
  }

  .round {
    position: fixed;
    z-index: 10001;
    right: 26px;
    bottom: 26px;
    width: 54px;
    height: 54px;
    border-radius: 50%;
  }

  .tab {
    flex: none;
    flex-direction: column;
    gap: 12px;
    width: var(--button-width, 48px);
    height: var(--button-height, auto);
    min-height: 100px;
    max-height: 100%;
    padding: 16px 0;
    font-size: var(--text-size, 18px);
    border-radius: 8px 0 0 8px;
  }

  .icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1em;
    height: 1em;
    font-size: var(--text-size, 24px);
    line-height: 1;
  }

  .round img {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    object-fit: cover;
  }

  img,
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (max-width: 480px) {
    .round {
      right: 8px;
      bottom: 8px;
      width: 44px;
      height: 44px;
    }
  }
</style>
