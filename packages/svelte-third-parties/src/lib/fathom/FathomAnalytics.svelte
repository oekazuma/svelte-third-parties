<script lang="ts">
  import { initFathom, type FathomProps } from './fathom.js';

  const props: FathomProps = $props();

  // Not `onMount`: children run theirs before this component, so their events would find no Fathom.
  $effect.pre(() => initFathom(props));
</script>
