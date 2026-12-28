<script lang="ts">
  import L from 'leaflet';
  import { MapContainer, Marker, Popup } from 'svelte-third-parties/leaflet';

  const svg = (name: string, size: number) =>
    `data:image/svg+xml;name=${name},` +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" />`);

  // What pages do whose bundler loses the images of Leaflet
  delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
  L.Icon.Default.mergeOptions({ iconUrl: svg('page', 20), iconRetinaUrl: svg('page', 20), shadowUrl: svg('page', 20) });

  let map = $state.raw<L.Map>();
  let place = $state.raw<L.LatLngExpression>();
  let zoom = $state(5);
  let moves = $state(0);
  let maps = $state<L.Map[]>([]);
  $effect(() => {
    Object.assign(window, { map, same: maps.length === 2 && maps.every((map) => map.options.crs === L.CRS.Simple) });
  });
</script>

<!-- Playwright can move the mouse within a millisecond, which Leaflet takes for a throw that glides for minutes -->
<MapContainer
  bind:map
  center={place}
  {zoom}
  inertia={false}
  style="height: 200px"
  eventHandlers={{
    moveend: ({ target }) => {
      moves += 1;
      place = target.getCenter();
      zoom = target.getZoom();
    }
  }}
>
  <Marker position={[10, 10]} alt="Late" eventHandlers={{ add: ({ target }) => target.openPopup() }}>
    <Popup>Open from the start</Popup>
  </Marker>
</MapContainer>
<output>{JSON.stringify({ moves, place, zoom })}</output>
<button onclick={() => (place = [10, 10])}>Find</button>

{#each [L.CRS.Simple, 'Simple'] as const as crs, index (index)}
  <MapContainer
    bind:map={() => maps[index], (map) => map && (maps[index] = map)}
    {crs}
    center={[0, 0]}
    zoom={0}
    style="height: 200px"
    loading="eager"
  >
    <Marker position={[0, 0]} alt="Default" />
    <Marker position={[50, 50]} alt="Icon" icon={new L.Icon({ iconUrl: svg('icon', 10), iconSize: [10, 10] })} />
    <Marker position={[-50, 50]} icon={{ html: '<i>div</i>', className: 'div' }} />
  </MapContainer>
{/each}
