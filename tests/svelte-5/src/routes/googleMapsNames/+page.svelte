<script lang="ts">
  import { APIProvider, AdvancedMarker, Map, Pin } from 'svelte-third-parties/google-maps';
  import MapName from '../../lib/MapName.svelte';

  let id = $state('default');
  let shown = $state(true);
  let error = $state('');
</script>

<button onclick={() => (id = 'other')}>Rename map</button>
<button onclick={() => (shown = false)}>Remove map</button>
<output>{error}</output>

<APIProvider
  apiKey="KEY"
  onError={() => {
    throw new Error('from a handler');
  }}
/>
<APIProvider apiKey="KEY" onError={(reason) => (error = (reason as Error).message)}>
  <MapName />
  <MapName id="default" />
  <MapName id="other" />
  <AdvancedMarker position={{ lat: 35, lng: 139 }} title="Outside" anchorLeft={shown ? '0px' : undefined}>
    <Pin />
  </AdvancedMarker>
  <Map loading="eager" mapId="DEMO_MAP_ID" mapTypeId="hybrid" style="height: 200px" />
  {#if shown}
    <Map loading="eager" mapTypeId="satellite" {id} style="height: 200px" />
  {/if}
</APIProvider>
