<script lang="ts">
  import { APIProvider, InfoWindow, Map } from 'svelte-third-parties/google-maps';

  let errors = $state<string[]>([]);
  let retried = $state(false);
</script>

<output>{errors.join(', ')}</output>
<button onclick={() => (retried = true)}>Second provider</button>

<div style="height: 200px">
  <APIProvider apiKey="KEY" onError={(error) => errors.push((error as Error).message)}>
    <Map loading="eager" id="first" defaultBounds={{ north: 36, south: 35, west: 139, east: 140, padding: 10 }}>
      <InfoWindow position={{ lat: 35.5, lng: 139.5 }} headerContent="Header">Text</InfoWindow>
    </Map>
  </APIProvider>
</div>

{#if retried}
  <div style="height: 200px">
    <APIProvider apiKey="OTHER">
      <Map loading="eager" id="second" />
    </APIProvider>
  </div>
{/if}

<div style="margin-top: 3000px; height: 200px">
  <APIProvider apiKey="KEY">
    <Map id="far" defaultCenter={{ lat: 35, lng: 139 }} defaultZoom={5} />
  </APIProvider>
</div>
