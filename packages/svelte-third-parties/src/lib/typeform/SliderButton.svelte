<script lang="ts">
  import ModalButton, { type ModalButtonProps } from './ModalButton.svelte';

  interface Props extends ModalButtonProps {
    /** The side that the form comes from. Defaults to `right`. */
    position?: 'left' | 'right';
    /** Defaults to 800 pixels. */
    width?: number | string;
  }

  let { position = 'right', width = 800, ...props }: Props = $props();

  let modal: ModalButton;

  export const open = () => modal.open();
  export const close = () => modal.close();
  export const toggle = () => modal.toggle();
  export const refresh = () => modal.refresh();
  export const focus = () => modal.focus();
</script>

<ModalButton bind:this={modal} {...props} embedType="popup-drawer" place={position} {width} height="100%" />
