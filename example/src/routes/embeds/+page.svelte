<script lang="ts">
  import { GoogleMapsEmbed, YouTubeEmbed } from 'svelte-third-parties/google';
</script>

<h1>Embeds</h1>

<YouTubeEmbed videoid="ogfYd705cRs" height={400} />

<!-- replace the key with your own to see the map -->
<GoogleMapsEmbed apiKey="XYZ" mode="place" q="Brooklyn Bridge, New York, NY" width="100%" height={300} />
