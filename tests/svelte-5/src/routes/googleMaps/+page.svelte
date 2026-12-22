<script lang="ts">
  import { resolve } from '$app/paths';
  import { APIProvider, AdvancedMarker, InfoWindow, Map, Pin } from 'svelte-third-parties/google-maps';
  import MapName from '../../lib/MapName.svelte';

  const tokyo = { lat: 35.68, lng: 139.76 };
  const osaka = { lat: 34.69, lng: 135.5 };

  let log = $state<string[]>([]);
  let shown = $state(true);
  let open = $state(false);
  let markerShown = $state(true);
  let count = $state(0);
  let center = $state(tokyo);
  let zoom = $state(12);
  let title = $state('Tokyo');
  let colorScheme = $state<'LIGHT' | 'DARK'>('LIGHT');
  let gestureHandling = $state('cooperative');
  // Not reactive on purpose, so the component must not rely on it
  // svelte-ignore non_reactive_update
  let pinMarker: google.maps.marker.AdvancedMarkerElement | undefined;
  let marker = $state<google.maps.marker.AdvancedMarkerElement>();
</script>

<a href={resolve('/')}>Top</a>
<button onclick={() => (shown = !shown)}>Toggle map</button>
<button onclick={() => (markerShown = !markerShown)}>Toggle marker</button>
<button onclick={() => (center = osaka)}>Osaka</button>
<button onclick={() => (zoom += 1)}>Zoom in</button>
<button onclick={() => (title = 'Capital')}>Rename</button>
<button onclick={() => (colorScheme = 'DARK')}>Dark</button>
<button onclick={() => (gestureHandling = 'greedy')}>Greedy</button>
<button onclick={() => log.push(`pin ${pinMarker?.tagName}`)}>Pin marker</button>
<output>{log.join(', ')}</output>

<APIProvider
  apiKey="KEY"
  language="ja"
  libraries={['marker']}
  nonce="abc"
  onLoad={() => log.push('load')}
  onError={(error) => log.push(`error ${(error as Error).message}`)}
>
  <MapName />
  {#if shown}
    <Map
      {center}
      {zoom}
      {colorScheme}
      {gestureHandling}
      mapId="DEMO_MAP_ID"
      class="box"
      onClick={({ detail }) => log.push(`click ${detail.latLng?.lat}`)}
      onCameraChanged={({ detail }) => (zoom = detail.zoom)}
    >
      {#snippet placeholder()}<p>Loading</p>{/snippet}
      {#if markerShown}
        <AdvancedMarker position={tokyo} {title} onClick={() => (open = true)} bind:marker class="label">
          <button onclick={() => count++}>Count {count}</button>
          {#if count > 1}<b>many</b>{/if}
        </AdvancedMarker>
      {/if}
      <AdvancedMarker
        position={osaka}
        onDragEnd={({ latLng }) => log.push(`dragend ${latLng?.lat().toFixed(1)}`)}
        bind:marker={pinMarker}
      >
        <Pin background={count > 0 ? 'red' : 'blue'} glyphText="O" />
      </AdvancedMarker>
      {#if open}
        <InfoWindow anchor={marker} pixelOffset={[0, -count]} onClose={() => (open = false)}>
          {#snippet headerContent()}<i>{title}</i>{/snippet}
          <button onclick={() => count++}>Count in window {count}</button>
        </InfoWindow>
      {/if}
      <MapName />
    </Map>
  {/if}
</APIProvider>

<style>
  :global(.box) {
    height: 300px;
  }
</style>
