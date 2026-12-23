<script lang="ts">
  import { page } from '$app/state';
  import { APIProvider, Map } from 'svelte-third-parties/google-maps';

  let camera = $state.raw({ center: { lat: 35.68, lng: 139.76 }, zoom: 15.7, heading: 90, tilt: 45 });
  let colorScheme = $state<'LIGHT' | 'DARK'>('LIGHT');
</script>

<button onclick={() => (colorScheme = 'DARK')}>Dark</button>
<output>{camera.zoom} {camera.heading} {camera.tilt}</output>

<div style="height: 300px">
  <APIProvider apiKey="KEY">
    {#if page.url.searchParams.has('bounds')}
      <Map
        loading="eager"
        renderingType="VECTOR"
        defaultBounds={{ north: 36, south: 35, west: 139, east: 140 }}
        defaultZoom={15.3}
      />
    {:else}
      <!-- Written as in the documentation of @vis.gl/react-google-maps -->
      <Map
        loading="eager"
        renderingType="VECTOR"
        {colorScheme}
        {...camera}
        onCameraChanged={({ detail }) => (camera = detail)}
      />
    {/if}
  </APIProvider>
</div>
