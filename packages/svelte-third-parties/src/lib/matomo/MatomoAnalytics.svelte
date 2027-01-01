<script lang="ts">
  import { initMatomo, type MatomoProps } from './matomo.js';

  const props: MatomoProps = $props();

  // Not `onMount`: children run theirs before this component, so their events would find no Matomo.
  $effect.pre(() => initMatomo(props));
</script>
