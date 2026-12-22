<script lang="ts">
  import { GoogleMapsEmbed } from 'svelte-third-parties/google';

  const maptype: string = 'satellite';
</script>

<GoogleMapsEmbed apiKey="KEY" mode="place" q="Brooklyn Bridge, New York, NY" width="100%" height={200} />
<GoogleMapsEmbed
  apiKey="KEY"
  mode="view"
  center="1,2"
  {maptype}
  title="Attributes"
  aria-describedby="note"
  data-testid="map"
  referrerpolicy="origin"
/>
