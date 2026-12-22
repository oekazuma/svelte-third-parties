<script lang="ts">
  import { initGTM, type GoogleTagManagerProps } from './gtm.js';

  const props: GoogleTagManagerProps = $props();

  // Not `onMount`: children run theirs before this component, so their events would precede `gtm.start`.
  $effect.pre(() => initGTM(props));
</script>
