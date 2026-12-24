<script lang="ts" module>
  import type { SchedulingPageProps } from './SchedulingPage.svelte';

  export interface PopupModalProps extends SchedulingPageProps {
    open?: boolean;
    /** Called when the visitor closes the popup. Set `open` to `false` here, unless you use `bind:open`. */
    onModalClose?: (event: Event) => void;
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import SchedulingPage from './SchedulingPage.svelte';

  interface Props extends PopupModalProps {
    /** @internal */
    embedType?: 'PopupText' | 'PopupWidget';
  }

  let { open = $bindable(false), onModalClose, embedType = 'PopupText', ...options }: Props = $props();

  let dialog = $state.raw<HTMLDialogElement>();
  let mounted = $state(false);

  onMount(() => {
    mounted = true;
  });

  // The element stays in the page while it is closed, because only `close` gives the focus back
  $effect(() => {
    if (open && !dialog?.open) dialog?.showModal();
    if (!open) dialog?.close();
  });

  const close = () => dialog?.close();

  function onclose(event: Event) {
    // The page itself has closed it, or has opened it again in the meantime
    if (!open || dialog?.open) return;
    open = false;
    onModalClose?.(event);
  }
</script>

<!-- Not on the server, because a browser would move it out of a paragraph. -->
{#if mounted}
  <dialog
    bind:this={dialog}
    class="svelte-third-parties-calendly"
    aria-label={options.iframeTitle ?? 'Calendly Scheduling Page'}
    {onclose}
    onclick={(event) => event.target === dialog && close()}
  >
    {#if open}
      <button type="button" aria-label="Close" onclick={close}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m2 2 16 16M18 2 2 18" /></svg>
      </button>
      <SchedulingPage {...options} {embedType} onescape={close} />
    {/if}
  </dialog>
{/if}

<style>
  :global(html:has(dialog.svelte-third-parties-calendly[open])) {
    overflow: hidden;
  }

  dialog {
    box-sizing: border-box;
    width: 80%;
    min-width: 900px;
    max-width: 1000px;
    height: 90%;
    max-height: 700px;
    margin: auto;
    padding: 0;
    border: 0;
    background: none;
  }

  dialog::backdrop {
    background: rgb(31 31 31 / 40%);
  }

  button {
    position: fixed;
    top: 18px;
    right: 18px;
    width: 32px;
    height: 32px;
    padding: 6px;
    border: 0;
    background: none;
    cursor: pointer;
  }

  button:focus-visible {
    outline: 2px solid #fff;
    box-shadow: 0 0 0 4px #1f1f1f;
  }

  svg {
    display: block;
    fill: none;
    stroke: #fff;
    stroke-width: 3;
    stroke-linecap: round;
  }

  @media (max-width: 975px) {
    dialog {
      width: 100%;
      min-width: 0;
      max-width: none;
      height: calc(100% - 50px);
      max-height: none;
      margin: 50px 0 0;
    }

    button {
      top: 9px;
      right: 9px;
    }
  }
</style>
