<script lang="ts">
  import { initTikTokPixel, type TikTokPixelProps } from './pixel.js';

  const props: TikTokPixelProps = $props();

  // Not `onMount`: children run theirs before this component, so their events would find no pixel.
  $effect.pre(() => initTikTokPixel(props));
</script>
