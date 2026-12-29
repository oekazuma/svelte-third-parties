<script lang="ts">
  import type { Snippet } from 'svelte';
  import { initPlausible, type PlausibleProps } from './plausible.js';

  const props: PlausibleProps & { children?: Snippet } = $props();

  // Not `onMount`: children run theirs before this component, so their events would find no Plausible.
  $effect.pre(() => initPlausible(props));
</script>

{@render props.children?.()}
