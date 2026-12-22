<script lang="ts">
  import { initGA, type GoogleAnalyticsProps } from './ga.js';

  const props: GoogleAnalyticsProps = $props();

  // Not `onMount`: children run theirs before this component, so their events would precede the `config` command.
  $effect.pre(() => initGA(props));
</script>
