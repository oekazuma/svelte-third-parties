<script lang="ts">
  import type { LatLngExpression, Map } from 'leaflet';
  import type { Snippet } from 'svelte';
  import { MapContainer, Marker, Popup, Tooltip } from 'svelte-third-parties/leaflet';
  import Zoom from './Zoom.svelte';

  const image =
    'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" />');

  let map = $state.raw<Map>();
  let late = $state.raw<Map>();
  let place = $state.raw<LatLngExpression>();
  let own = $state(false);
  let loaded = $state(false);

  $effect(() => {
    Object.assign(window, { map, late });
  });
</script>

{#snippet label()}<b data-testid="label">Sold</b>{/snippet}
{#snippet body()}<p>Loaded</p>{/snippet}

{#snippet pins(icon: Snippet)}
  <Marker position={[0, 0]} icon={own ? icon : { html: '', iconSize: [40, 60], iconAnchor: [10, 50] }} />
  <Marker position={[0, 40]} alt="Image" icon={own ? icon : { iconUrl: image, iconSize: [20, 20] }}>
    <Tooltip>Tip</Tooltip>
  </Marker>
{/snippet}

<MapContainer bind:map id="map" center={[0, 0]} zoom={2} style="height: 400px; width: 600px" loading="eager">
  {@render pins(label)}
  <Popup position={[-20, -20]} children={loaded ? body : undefined} autoClose={false} closeOnClick={false} />
  <Marker position={[-30, 30]} alt="Outer">
    <Popup minWidth={210}>
      <MapContainer center={[0, 0]} zoom={1} style="height: 150px; width: 200px" loading="eager">
        <Popup position={[0, 0]}><p data-testid="inner">Inner</p></Popup>
      </MapContainer>
    </Popup>
  </Marker>
</MapContainer>

<MapContainer bind:map={late} center={place} style="height: 100px" loading="eager">
  <Zoom />
</MapContainer>

<button onclick={() => (own = true)}>Own</button>
<button onclick={() => (loaded = true)}>Load</button>
<button onclick={() => (place = [10, 20])}>Find</button>
