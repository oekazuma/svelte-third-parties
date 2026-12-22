<script lang="ts">
  import { GoogleMapsEmbed } from 'svelte-third-parties/google';

  const maptype: string = 'satellite';
  const attributes = { 'data-testid': 'map', srcdoc: 'not a map' };
</script>

<GoogleMapsEmbed apiKey="KEY" mode="place" q="Brooklyn Bridge, New York, NY" width="100%" height={200} />
<GoogleMapsEmbed
  apiKey="KEY"
  mode="view"
  center="1,2"
  {maptype}
  title="Attributes"
  aria-describedby="note"
  referrerpolicy="origin"
  {...attributes}
/>
