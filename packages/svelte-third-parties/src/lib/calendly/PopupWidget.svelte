<script lang="ts">
  import PopupModal from './PopupModal.svelte';
  import type { SchedulingPageProps } from './SchedulingPage.svelte';

  interface Props extends SchedulingPageProps {
    /** Defaults to `Schedule time with me`. */
    text?: string;
    /** Color of the button. Defaults to `#00a2ff`. */
    color?: string;
    /** Defaults to `#ffffff`. */
    textColor?: string;
    /** Adds "powered by Calendly" to the button. */
    branding?: boolean;
  }

  let { text = 'Schedule time with me', color, textColor, branding = false, ...options }: Props = $props();

  let open = $state(false);
</script>

<button type="button" style:background={color} style:color={textColor} onclick={() => (open = true)}>
  {text}
  {#if branding}<small>powered by Calendly</small>{/if}
</button>
<!-- No `bind:open`: before Svelte 5.25.6 it makes the server throw with esrap 1.4.9 -->
<PopupModal {...options} embedType="PopupWidget" {open} onModalClose={() => (open = false)} />

<style>
  button {
    position: fixed;
    right: 20px;
    bottom: 15px;
    z-index: 9998;
    min-height: 45px;
    padding: 0 30px;
    border: 0;
    border-radius: 25px;
    background: #00a2ff;
    box-shadow: 0 2px 5px rgb(0 0 0 / 25%);
    color: #fff;
    font: bold 14px / 1.2 sans-serif;
    cursor: pointer;
  }

  button:focus-visible {
    outline: 2px solid #fff;
    box-shadow: 0 0 0 4px #1f1f1f;
  }

  small {
    display: block;
    font-size: 12px;
  }
</style>
