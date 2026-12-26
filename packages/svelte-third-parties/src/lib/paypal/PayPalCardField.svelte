<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { whenNear } from '../load-script.js';
  import { getCardFields } from './card-fields.svelte.js';
  import type { CardFieldProps, CardFieldType } from './types.js';

  let { type, containerClassName, containerStyles, ...options }: CardFieldProps & { type: CardFieldType } = $props();

  let box: HTMLElement;

  const fields = getCardFields('A card field of PayPal');
  // As text, because a new object with the same values must not empty the fields
  const text = $derived(JSON.stringify(options));

  onMount(() => whenNear(box, fields.load));

  $effect(() =>
    fields.show(
      type,
      untrack(() => text),
      box
    )
  );

  $effect(() => fields.compare(type, text));
</script>

<div bind:this={box} class={containerClassName} style={containerStyles}></div>

<style>
  /* Keeps the place free until the field is there. PayPal would make it 150 pixels high. */
  :where(div) {
    height: 3rem;
  }
</style>
