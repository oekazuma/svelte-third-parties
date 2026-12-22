<script lang="ts">
  import { useMap } from 'svelte-third-parties/google-maps';

  const map = useMap();
</script>

<p data-testid="map-type">{map.current ? map.current.getMapTypeId() : 'no map'}</p>
