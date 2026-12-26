<script lang="ts">
  import ModalButton, { type ModalButtonProps } from './ModalButton.svelte';

  interface Props extends ModalButtonProps {
    /** Size of the popup in percent of the window. Defaults to `100`, which leaves a border of 40 pixels. */
    size?: number;
    /** Width of the popup, together with `height`. */
    width?: number | string;
    height?: number | string;
  }

  let { size = 100, width, height, ...props }: Props = $props();

  let modal: ModalButton;
  const side = $derived(`calc(${size}% - 80px)`);
  const fixed = $derived(width !== undefined && height !== undefined);

  export const open = () => modal.open();
  export const close = () => modal.close();
  export const toggle = () => modal.toggle();
  export const refresh = () => modal.refresh();
  export const focus = () => modal.focus();
</script>

<ModalButton
  bind:this={modal}
  {...props}
  embedType="popup-blank"
  place="center"
  width={fixed ? width! : side}
  height={fixed ? height! : side}
/>
