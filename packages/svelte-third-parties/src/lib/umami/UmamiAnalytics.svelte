<script lang="ts">
  import { initUmami, type UmamiProps } from './umami.js';

  const props: UmamiProps = $props();

  // Not `onMount`: children run theirs before this component, so their events would find no Umami.
  $effect.pre(() => initUmami(props));
</script>
