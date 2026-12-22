<script lang="ts">
  import { YouTubeEmbed } from 'svelte-third-parties/google';

  const playlabel = 'Play "Next.js Conf"';
  let videoid = $state('ogfYd705cRs');
</script>

<YouTubeEmbed {videoid} {playlabel} params="controls=0" width="100%" height={300} />

<button onclick={() => (videoid = 'jNQXAC9IVRw')}>Change video</button>
