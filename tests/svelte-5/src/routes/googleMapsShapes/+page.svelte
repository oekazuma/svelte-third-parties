<script lang="ts">
  import {
    APIProvider,
    Circle,
    ControlPosition,
    Map,
    MapControl,
    Polygon,
    Polyline,
    Rectangle
  } from 'svelte-third-parties/google-maps';

  type Position = google.maps.LatLng | google.maps.LatLngLiteral;

  let log = $state<string[]>([]);
  let shown = $state(true);
  let second = $state(false);
  let colorScheme = $state<'LIGHT' | 'DARK'>('LIGHT');
  let strokeColor = $state<string | undefined>('red');
  let center = $state<Position>({ lng: 2, lat: 1 });
  let radius = $state(100);
  let paths = $state<Position[]>([
    { lat: 0, lng: 0 },
    { lat: 0, lng: 10 },
    { lat: 10, lng: 0 }
  ]);
  let bounds = $state<google.maps.LatLngBounds | google.maps.LatLngBoundsLiteral>({
    west: 0,
    east: 2,
    north: 2,
    south: 0
  });
  let encodedPath = $state('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
  let position = $state<ControlPosition>(ControlPosition.TOP_LEFT);
  let count = $state(0);
  let polygon = $state<google.maps.Polygon>();

  const lats = (path: Position[]) => path.map(({ lat }) => (typeof lat === 'function' ? lat() : lat)).join('/');
</script>

<button onclick={() => (shown = !shown)}>Toggle shapes</button>
<button onclick={() => (colorScheme = 'DARK')}>Dark</button>
<button onclick={() => (strokeColor = undefined)}>Default color</button>
<button onclick={() => paths.push({ lat: 20, lng: 20 })}>Add a point</button>
<button onclick={() => (radius = 300)}>Grow</button>
<button onclick={() => (encodedPath = '')}>Empty line</button>
<button onclick={() => (position = ControlPosition.BOTTOM_CENTER)}>Move control</button>
<button onclick={() => (second = true)}>Second map</button>
<button onclick={() => (log = [])}>Clear</button>
<output>{log.join(', ')}</output>
<p data-testid="polygon">{polygon?.getPath().getLength() ?? 'none'}</p>

<APIProvider apiKey="KEY">
  <Map loading="eager" {colorScheme} style="height: 300px">
    {#if shown}
      <Circle
        {center}
        {radius}
        onCenterChanged={(value) => {
          if (value) center = value;
          log.push(`center ${value?.lat()}`);
        }}
        onRadiusChanged={(value) => {
          radius = value;
          log.push(`radius ${value}`);
        }}
      />
      <Polygon
        {paths}
        {strokeColor}
        bind:polygon
        onPathsChanged={([path]) => {
          paths = path;
          log.push(`paths ${lats(path)}`);
        }}
        onDragEnd={() => log.push(`dragend ${lats(paths)}`)}
      />
      <Polyline
        {encodedPath}
        onMouseOver={() => log.push('over')}
        onPathChanged={(path) => log.push(`path ${path.length}`)}
      />
      <Polyline defaultPath={[{ lat: 1, lng: 1 }]} strokeWeight={2} />
      <Polyline />
      <Rectangle
        {bounds}
        editable={false}
        onBoundsChanged={(value) => {
          if (value) bounds = value;
          log.push(`bounds ${value?.toJSON().north}`);
        }}
      />
      <MapControl {position} class="control"><button onclick={() => count++}>Control {count}</button></MapControl>
    {/if}
  </Map>
</APIProvider>

{#if second}
  <APIProvider apiKey="KEY" onError={(error) => log.push(`error ${(error as Error).message}`)}>
    <Map loading="eager" style="height: 300px" />
  </APIProvider>
{/if}
