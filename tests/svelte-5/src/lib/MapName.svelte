<script lang="ts">
  import { useMap } from 'svelte-third-parties/google-maps';

  let { id }: { id?: string } = $props();

  // svelte-ignore state_referenced_locally
  const map = useMap(id);
</script>

<p data-testid="map-type">{map.current ? map.current.getMapTypeId() : 'no map'}</p>
