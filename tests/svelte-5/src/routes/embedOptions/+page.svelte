<script lang="ts">
  import { GoogleMapsEmbed, YouTubeEmbed } from 'svelte-third-parties/google';

  let title = $state('First title');
  let height = $state<number>();
</script>

<YouTubeEmbed videoid="ogfYd705cRs" {title} {height} style="width: 320px; max-width: none" />
<GoogleMapsEmbed apiKey="KEY" mode="place" q="Oslo" width={300} style="width: 50%; height: 120px" />

<button onclick={() => (height = 100)}>Resize</button>
<button onclick={() => (title = 'Second title')}>Rename</button>
