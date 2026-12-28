<script lang="ts">
  import type { Control } from 'leaflet';
  import { untrack } from 'svelte';
  import { getLeaflet } from './context.js';
  import { follow, place, withoutUndefined } from './layer.svelte.js';

  let props: Control.AttributionOptions = $props();

  const { L, map } = getLeaflet('AttributionControl');
  const control = untrack(() => new L.Control.Attribution(withoutUndefined({ ...props })));
  follow(
    () => props.position,
    (position) => {
      if (position && position !== control.getPosition()) control.setPosition(position);
    }
  );
  place(control, map);
</script>
