<script lang="ts">
  import { resolve } from '$app/paths';
  import { fade } from 'svelte/transition';
  import type {
    FeatureGroup as Group,
    GeoJSONOptions,
    LatLngBoundsExpression,
    Map,
    PathOptions,
    Polyline as Line,
    StyleFunction
  } from 'leaflet';
  import {
    Circle,
    CircleMarker,
    FeatureGroup,
    GeoJSON,
    ImageOverlay,
    LayerGroup,
    LayersControl,
    MapContainer,
    Marker,
    Pane,
    Polygon,
    Polyline,
    Popup,
    Rectangle,
    SVGOverlay,
    TileLayer,
    Tooltip,
    VideoOverlay,
    WMSTileLayer
  } from 'svelte-third-parties/leaflet';

  const svg = (color: string) =>
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="${color}"/></svg>`
    );
  const feature = (name: string, lng: number, geometry: object) => ({
    type: 'Feature' as const,
    properties: { name, lng },
    geometry: geometry as never
  });
  const area = (lng: number) => ({
    type: 'Polygon',
    coordinates: [
      [
        [lng, 0],
        [lng + 20, 0],
        [lng + 20, 20],
        [lng, 20],
        [lng, 0]
      ]
    ]
  });
  const collection = (...features: ReturnType<typeof feature>[]) => ({ type: 'FeatureCollection' as const, features });

  const style: StyleFunction = (feature) => {
    if (feature?.geometry.type === 'Point') throw new Error('Leaflet asks only for the look of lines and areas');
    return { className: 'feature', color: feature?.properties.name === selected ? 'red' : 'blue' };
  };
  const onEachFeature: GeoJSONOptions['onEachFeature'] = (feature, layer) => {
    if (feature.properties.name === 'Own') (layer as Line).setStyle({ color: 'black' });
  };

  let shapes = $state.raw<Map>();
  let images = $state.raw<Map>();
  let layers = $state.raw<Map>();
  let line = $state.raw<Line>();
  let group = $state.raw<Group>();
  $effect(() => {
    Object.assign(window, { shapes, images, layers, line, group });
  });

  let log = $state<string[]>([]);
  const add = (text: string) => void log.push(text);

  const dashes = $state([4, 2]);
  let circle = $state<{ center: [number, number]; radius: number; pathOptions: PathOptions }>({
    center: [40, -60],
    radius: 1_000_000,
    pathOptions: { color: 'red', dashArray: dashes, className: 'circle', attribution: 'First source' }
  });
  let points = $state<[number, number][]>([
    [-40, -80],
    [-40, -40]
  ]);
  let corner = $state(10);
  let look = $state<PathOptions>({ color: 'purple' });
  let more = $state(false);
  let selected = $state<string>();
  let data = $state.raw<ReturnType<typeof collection>>();

  let bounds = $state.raw<LatLngBoundsExpression>([
    [10, -80],
    [50, -20]
  ]);
  let drawing = $state.raw<LatLngBoundsExpression>([
    [-50, -80],
    [-10, -20]
  ]);
  let color = $state('red');
  let opacity = $state(0.5);
  let playing = $state(false);
  let server = $state('a');
  let tone = $state('light');
  let time = $state<string | undefined>('2026-01-01');
  let video = $state('a');
  let wmsLayers = $state('roads');

  let light = $state(true);
  let traffic = $state({ checked: false });
  let collapsed = $state(true);
  let tiles = $state('light');
  let paned = $state(true);
  let control = $state(true);
  let note = $state<[number, number]>();
  let places = $state(true);
  let version = $state(1);
</script>

<MapContainer
  bind:map={shapes}
  id="shapes"
  center={[0, 0]}
  zoom={2}
  style="height: 400px; width: 600px"
  loading="eager"
>
  <Circle {...circle} eventHandlers={{ move: () => add('move'), click: () => add('circle') }}>
    <Popup>Circle</Popup>
  </Circle>
  <CircleMarker center={[40, 0]} radius={corner} className="dot" color="green">
    <Tooltip permanent>Dot</Tooltip>
  </CircleMarker>
  <Polyline positions={points} pathOptions={{ className: 'line' }} smoothFactor={0} bind:polyline={line} />
  <Rectangle
    bounds={[
      [30, 20],
      [50, 20 + corner]
    ]}
    className="rectangle"
  />
  <FeatureGroup bind:featureGroup={group} pathOptions={look} eventHandlers={{ click: () => add('group') }}>
    <Popup>Group</Popup>
    <Polygon
      positions={[
        [-50, 0],
        [-50, 30],
        [-20, 30],
        [-20, 0]
      ]}
      className="area"
    />
    {#if more}
      <CircleMarker center={[-40, 60]} radius={12} className="later" weight={1} pathOptions={{ color: 'orange' }} />
      <CircleMarker center={[-20, 60]} radius={12} className="last" />
    {/if}
  </FeatureGroup>
  <GeoJSON
    {data}
    {style}
    {onEachFeature}
    eventHandlers={{ click: ({ propagatedFrom }) => (selected = propagatedFrom.feature.properties.name) }}
  >
    <Popup>Feature {selected}</Popup>
    <Tooltip permanent>Areas</Tooltip>
  </GeoJSON>
</MapContainer>

<MapContainer
  bind:map={images}
  id="images"
  center={[0, 0]}
  zoom={2}
  style="height: 400px; width: 600px"
  loading="eager"
>
  <ImageOverlay url={svg(color)} {bounds} {opacity} alt="Plan"><Popup>Image</Popup></ImageOverlay>
  <VideoOverlay
    url="https://videos.example/{video}.mp4"
    bounds={[
      [10, 20],
      [50, 80]
    ]}
    play={playing}
    muted
    className="video"
    zIndex={2}
  />
  <SVGOverlay
    attributes={{ viewBox: '0 0 10 10', preserveAspectRatio: 'none', class: tone, style: `color: ${color}` }}
    zIndex={3}
    bounds={drawing}
    {opacity}
    interactive
    className="drawing"
    eventHandlers={{ click: () => add(`drawing ${color}`) }}
  >
    <rect width="10" height="10" fill={color} data-testid="rect" />
    {#if more}<circle cx="5" cy="5" r="2" data-testid="circle" />{/if}
  </SVGOverlay>
  <WMSTileLayer
    url="https://wms.example/?map={server}"
    layers={wmsLayers}
    format="image/png"
    transparent
    params={time ? { time } : {}}
  />
</MapContainer>

<MapContainer
  bind:map={layers}
  id="layers"
  center={[0, 0]}
  zoom={2}
  style="height: 400px; width: 600px"
  loading="eager"
  eventHandlers={{
    baselayerchange: ({ name }) => add(`base ${name}`),
    overlayadd: ({ name }) => add(`+${name}`),
    overlayremove: ({ name }) => add(`-${name}`)
  }}
>
  {#if control}
    <LayersControl {collapsed}>
      {#if light}
        <LayersControl.BaseLayer name="Light" checked>
          {#key tiles}<TileLayer url="https://tiles.example/{tiles}/{'{z}/{x}/{y}'}.png" />{/key}
        </LayersControl.BaseLayer>
      {/if}
      <LayersControl.BaseLayer name="Dark"
        ><TileLayer url="https://tiles.example/dark/{'{z}/{x}/{y}'}.png" /></LayersControl.BaseLayer
      >
      <LayersControl.Overlay name="Traffic" {...traffic}>
        <LayerGroup>
          <Marker position={[0, 0]} alt="Jam"><Popup>Slow</Popup></Marker>
          <Circle center={[20, 20]} radius={500_000} className="jam" />
          <Tooltip position={[-30, 0]} permanent>Label of the traffic</Tooltip>
        </LayerGroup>
      </LayersControl.Overlay>
      <LayersControl.Overlay name="Places" checked={places}>
        {#key version}
          <Marker position={[-60, 60]} alt="Place">
            <Popup autoPan={false}><p out:fade|global={{ duration: 300 }}>Place {version}</p></Popup>
          </Marker>
        {/key}
      </LayersControl.Overlay>
    </LayersControl>
  {/if}
  {#if note}
    <LayerGroup><Popup position={note} autoPan={false}>Note</Popup></LayerGroup>
  {/if}
  {#if paned}
    <Pane name="labels" class="mine" style="z-index: 650">
      <Circle center={[-20, -40]} radius={500_000} className="label" />
      <Marker position={[-20, 40]} alt="Label" />
    </Pane>
  {/if}
</MapContainer>

<button onclick={() => Object.assign(circle, { center: [40, -40], radius: 2_000_000, pathOptions: { color: 'blue' } })}
  >Circle</button
>
<button onclick={() => (circle = { ...circle })}>Same circle</button>
<button onclick={() => dashes.push(8)}>Dash</button>
<button onclick={() => (circle.pathOptions.attribution = 'Second source')}>Source</button>
<button onclick={() => points.push([-60, -40])}>Point</button>
<button onclick={() => (corner = 30)}>Corner</button>
<button onclick={() => (look = { color: 'teal' })}>Look</button>
<button onclick={() => (more = true)}>More</button>
<button
  onclick={() =>
    (data = collection(
      feature('First', 80, area(80)),
      feature('Own', 110, area(110)),
      feature('Pin', 90, { type: 'Point', coordinates: [90, -20] })
    ))}>Data</button
>
<button onclick={() => (data = collection(feature('Other', 80, area(80))))}>Other data</button>
<button onclick={() => (selected = 'Other')}>Select</button>
<button
  onclick={() => {
    bounds = [
      [0, -80],
      [50, -20]
    ];
    drawing = [
      [-60, -80],
      [-10, -20]
    ];
    color = 'blue';
    opacity = 1;
  }}>Image</button
>
<button onclick={() => (playing = !playing)}>Play</button>
<button onclick={() => (time = '2026-02-02')}>Time</button>
<button onclick={() => (time = undefined)}>No time</button>
<button onclick={() => (video = video === 'a' ? 'b' : 'a')}>Video</button>
<button onclick={() => (wmsLayers = 'rivers')}>WMS</button>
<button onclick={() => (traffic = { checked: !traffic.checked })}>Traffic</button>
<button onclick={() => (traffic = { ...traffic })}>Same traffic</button>
<button onclick={() => (collapsed = !collapsed)}>Collapse</button>
<button onclick={() => (tiles = 'other')}>Tiles</button>
<button onclick={() => (light = false)}>No light</button>
<button onclick={() => (paned = !paned)}>Pane</button>
<button onclick={() => ((server = 'b'), (wmsLayers = 'lakes'))}>Server</button>
<button onclick={() => (tone = 'dark')}>Tone</button>
<button onclick={() => (control = !control)}>Control</button>
<button onclick={() => (note = [-20, note ? -10 : -60])}>Note</button>
<button onclick={() => (places = !places)}>Places</button>
<button onclick={() => (version += 1)}>Version</button>

<a href={resolve('/')}>Home</a>

<output>{log.join(', ')}</output>
