<script lang="ts">
  import { initTagManager, type MatomoTagManagerProps } from './matomo.js';

  const props: MatomoTagManagerProps = $props();

  // Not `onMount`: children run theirs before this component, so their events would precede `mtm.Start`.
  $effect.pre(() => initTagManager(props));
</script>
