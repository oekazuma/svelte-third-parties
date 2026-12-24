<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import PopupModal from './PopupModal.svelte';
  import type { SchedulingPageProps } from './SchedulingPage.svelte';

  interface Props extends SchedulingPageProps, Omit<HTMLButtonAttributes, 'children' | 'type'> {
    text: string;
    class?: string;
    style?: string;
  }

  let { url, prefill, pageSettings, utm, iframeTitle, LoadingSpinner, text, onclick, ...attributes }: Props = $props();

  let open = $state(false);
</script>

<button
  {...attributes}
  type="button"
  onclick={(event) => {
    onclick?.(event);
    open = true;
  }}>{text}</button
>
<PopupModal {url} {prefill} {pageSettings} {utm} {iframeTitle} {LoadingSpinner} bind:open />
