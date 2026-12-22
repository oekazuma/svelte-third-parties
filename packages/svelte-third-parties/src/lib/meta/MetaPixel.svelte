<script lang="ts">
  import { initMetaPixel, type MetaPixelProps } from './pixel.js';

  const props: MetaPixelProps = $props();

  // Not `onMount`: children run theirs before this component, so their events would precede the `init` command.
  $effect.pre(() => initMetaPixel(props));
</script>
