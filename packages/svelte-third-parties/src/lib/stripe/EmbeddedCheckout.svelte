<script lang="ts">
  import { getContext } from 'svelte';
  import { EMBEDDED, type EmbeddedProvider } from './embedded-context.js';
  import type { EmbeddedCheckoutProps } from './types.js';

  let { id, class: className }: EmbeddedCheckoutProps = $props();

  let box: HTMLElement;

  const provider = getContext<EmbeddedProvider | undefined>(EMBEDDED);
  if (!provider) throw new Error('svelte-third-parties: EmbeddedCheckout has to be inside of EmbeddedCheckoutProvider');

  $effect(() => {
    const { page } = provider;
    if (!page) return;
    try {
      page.mount(box);
    } catch (reason) {
      provider.fail(reason);
      return;
    }
    return () => page.unmount();
  });
</script>

<div bind:this={box} {id} class={className}></div>
