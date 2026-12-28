<script lang="ts">
  import { useMap, useMapEvent, useMapEvents } from 'svelte-third-parties/leaflet';

  let { onLog }: { onLog: (entry: string) => void } = $props();

  const map = useMap();
  useMapEvents({ zoomend: () => onLog(`zoomend ${map.getZoom()}`) });
  useMapEvent('contextmenu', (event) => onLog(`contextmenu ${event.latlng.lat > 0}`));
</script>
