<script lang="ts">
  import type { Control } from 'leaflet';
  import { untrack } from 'svelte';
  import { getLeaflet } from './context.js';
  import { follow, place, withoutUndefined } from './layer.svelte.js';

  let props: Control.ScaleOptions = $props();

  const { L, map } = getLeaflet('ScaleControl');
  const control = untrack(() => new L.Control.Scale(withoutUndefined({ ...props })));
  follow(
    () => props.position,
    (position) => {
      if (position && position !== control.getPosition()) control.setPosition(position);
    }
  );
  place(control, map);
</script>
