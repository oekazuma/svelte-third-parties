<script lang="ts">
  import { VimeoEmbed } from 'svelte-third-parties/vimeo';

  const playlabel = 'Play "The Mountain"';
  let videoid = $state(22439234);
</script>

<VimeoEmbed {videoid} {playlabel} params="h=8272103f6e&loop=1" width="100%" height={300} class="custom" />

<button onclick={() => (videoid = videoid === 22439234 ? 59777392 : 22439234)}>Change video</button>
