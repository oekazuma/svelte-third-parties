<script lang="ts">
  import {
    AdvancedMarker,
    APIProvider,
    createStaticMapsUrl,
    Map,
    MarkerClusterer,
    StaticMap
  } from 'svelte-third-parties/google-maps';

  const near = [
    { id: 'a', position: { lat: 35.68, lng: 139.76 } },
    { id: 'b', position: { lat: 35.681, lng: 139.761 } },
    { id: 'c', position: { lat: 35.682, lng: 139.762 } }
  ];

  let log = $state<string[]>([]);
  let places = $state([...near, { id: 'far', position: { lat: 43.06, lng: 141.35 } }]);
  let colorScheme = $state<'LIGHT' | 'DARK'>('LIGHT');
  let shown = $state(true);
  let own = $state(false);
  let algorithmOptions = $state({ maxZoom: 16, radius: 60 });
  let count = $state(0);
  let onClusterClick = $state.raw<() => void>();
</script>

<button onclick={() => places.pop()}>Remove the last</button>
<button onclick={() => places.push({ id: 'd', position: { lat: 35.683, lng: 139.763 } })}>Add one</button>
<button onclick={() => places.forEach((place) => (place.position.lat = 35.68))}>Move all</button>
<button onclick={() => (places[0].position.lat = 10)}>Move the first</button>
<button onclick={() => (colorScheme = 'DARK')}>Dark</button>
<button onclick={() => (shown = !shown)}>Toggle clusterer</button>
<button onclick={() => (own = !own)}>Own clusters</button>
<button onclick={() => (algorithmOptions.maxZoom = 5)}>Fewer clusters</button>
<button onclick={() => (onClusterClick = () => log.push('cluster'))}>Own click</button>
<output>{log.join(', ')}</output>

{#snippet cluster(group: { count: number })}
  <button onclick={() => count++}>{group.count} places, {count} clicks</button>
{/snippet}

<APIProvider apiKey="KEY">
  <Map
    loading="eager"
    {colorScheme}
    mapId="DEMO_MAP_ID"
    defaultCenter={near[0].position}
    defaultZoom={10}
    style="height: 300px"
  >
    {#if shown}
      <MarkerClusterer {algorithmOptions} {onClusterClick} cluster={own ? cluster : undefined}>
        {#each places as place (place.id)}
          <AdvancedMarker
            position={place.position}
            title={place.id}
            onDrag={({ latLng }) => Object.assign(place.position, latLng?.toJSON())}
          />
        {/each}
      </MarkerClusterer>
    {/if}
  </Map>
</APIProvider>

<StaticMap
  url={createStaticMapsUrl({ apiKey: 'KEY', width: 600, height: 400, center: near[0].position, zoom: 12 })}
  alt="Tokyo"
  class="static"
  height="200"
/>
