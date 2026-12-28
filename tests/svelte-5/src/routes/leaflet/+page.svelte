<script lang="ts">
  import type {
    ControlPosition,
    LatLngBoundsExpression,
    LatLngExpression,
    Map,
    Marker as LeafletMarker
  } from 'leaflet';
  import { resolve } from '$app/paths';
  import {
    AttributionControl,
    MapContainer,
    Marker,
    Popup,
    ScaleControl,
    TileLayer,
    Tooltip,
    ZoomControl
  } from 'svelte-third-parties/leaflet';
  import Listeners from './Listeners.svelte';
  import Notes from './Notes.svelte';

  const own =
    'data:image/svg+xml,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"><circle r="30" /></svg>');

  let log = $state<string[]>([]);
  const add = (entry: string) => log.push(entry);

  let shown = $state(true);
  let map = $state.raw<Map>();
  let marker = $state.raw<LeafletMarker>();
  let height = $state(300);
  let look = $state('mine');

  let center = $state.raw<LatLngExpression>([35.68, 139.76]);
  let zoom = $state(12);
  let bounds = $state.raw<LatLngBoundsExpression>();

  let tiles = $state({
    url: 'https://tiles.example/a/{z}/{x}/{y}.png',
    attribution: 'Tiles A',
    opacity: 0.5,
    zIndex: 3
  });
  let corner = $state<ControlPosition>('bottomright');

  let pin = $state.raw({ position: { lat: 35.68, lng: 139.76 }, draggable: true, opacity: 1, zIndexOffset: 0 });
  let hasPin = $state(true);
  let label = $state('¥ 1,200');
  let place = $state.raw<LatLngExpression>();
  let logClicks = $state(true);
  let loaded = $state<boolean>(false);
  // Changes while Leaflet calls `load`
  const mapHandlers = $derived({
    load: () => {
      add('load');
      loaded = true;
    },
    ...(logClicks && { click: () => add('map click') }),
    ...(loaded && { dblclick: () => add('dblclick') })
  });

  $effect(() => {
    Object.assign(window, { map, marker });
  });
</script>

<div style="height: 3000px"></div>
{#if shown}
  <MapContainer
    bind:map
    {center}
    {zoom}
    {bounds}
    zoomControl={false}
    attributionControl={false}
    id="map"
    class={look}
    style="height: {height}px; width: 600px"
    aria-label="Stations"
    whenReady={() => add('ready')}
    eventHandlers={mapHandlers}
  >
    {#snippet placeholder()}<p>The map is loading</p>{/snippet}
    <TileLayer {...tiles} />
    <ZoomControl position={corner} />
    <AttributionControl prefix={false} />
    <ScaleControl imperial={false} />
    <Listeners onLog={add} />
    {#if hasPin}
      <Marker
        {...pin}
        bind:marker
        alt="Tokyo"
        eventHandlers={{
          add: () => add('pin added'),
          drag: (event) => (pin = { ...pin, position: event.target.getLatLng() }),
          dragend: () => add('dragend')
        }}
      >
        <Popup eventHandlers={{ remove: () => add('popup closed') }}><Notes onLog={add} /></Popup>
        <Tooltip direction="right">Tokyo station, {label}</Tooltip>
      </Marker>
    {/if}
    <Marker position={[35.7, 139.8]} icon={{ iconUrl: own, iconSize: [30, 30], className: 'own' }} alt="Own" />
    <Marker position={[35.66, 139.7]} title="Price">
      {#snippet icon()}<b data-testid="price">{label}</b>{/snippet}
      <Popup><p data-testid="price-popup">Room</p></Popup>
      <Tooltip permanent><span data-testid="price-tooltip">Free</span></Tooltip>
    </Marker>
    {#if place}
      <Popup position={place}><p data-testid="place">Here</p></Popup>
    {/if}
  </MapContainer>
{/if}

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => (height = 600)}>Grow</button>
<button onclick={() => (look = 'other')}>Look</button>
<button onclick={() => (center = [35.6, 139.7])}>Move</button>
<button onclick={() => (center = { lat: 35.6, lng: 139.7 })}>Same place</button>
<button onclick={() => (zoom = 14)}>Zoom</button>
<button
  onclick={() => {
    center = [36, 140];
    zoom = 9;
  }}>Move and zoom</button
>
<button
  onclick={() =>
    (bounds = [
      [34, 135],
      [36, 140]
    ])}>Bounds</button
>
<button onclick={() => (tiles.url = 'https://tiles.example/b/{z}/{x}/{y}.png')}>Tiles</button>
<button onclick={() => Object.assign(tiles, { attribution: 'Tiles B', opacity: 1, zIndex: 5 })}>Tile options</button>
<button onclick={() => (corner = 'topleft')}>Corner</button>
<button onclick={() => (pin = { ...pin, draggable: false, opacity: 0.3, zIndexOffset: 1000 })}>Pin options</button>
<button onclick={() => (pin = { ...pin, position: { lat: 35.69, lng: 139.77 } })}>Move pin</button>
<button onclick={() => marker?.openPopup()}>Open popup</button>
<button onclick={() => (hasPin = !hasPin)}>Pin</button>
<button onclick={() => (label = 'Sold out, sorry')}>Label</button>
<button onclick={() => (place = [35.7, 139.75])}>Place</button>
<button onclick={() => (place = [35.67, 139.78])}>Other place</button>
<button onclick={() => (logClicks = false)}>Ignore clicks</button>
<a href={resolve('/')}>Top</a>

<output>{log.join(', ')}</output>

<style>
  :global(.leaflet-popup-content) {
    margin: 4px;
  }
</style>
