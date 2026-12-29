<script lang="ts">
  import { initClarity, type ClarityProps } from './clarity.js';

  const props: ClarityProps = $props();

  // Not `onMount`: children run theirs before this component, so their calls would come before the default consent.
  $effect.pre(() => initClarity(props));
</script>
