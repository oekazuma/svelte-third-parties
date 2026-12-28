<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack, type Snippet } from 'svelte';
  import { getLeaflet, setLayersControl } from './context.js';
  import { follow, place, withoutUndefined } from './layer.svelte.js';

  interface Props extends Leaflet.Control.LayersOptions {
    /** `LayersControl.BaseLayer` and `LayersControl.Overlay`. */
    children?: Snippet;
    /** The [control](https://leafletjs.com/reference.html#control-layers), for `bind:layersControl`. */
    layersControl?: Leaflet.Control.Layers;
  }

  let { children, layersControl = $bindable(), ...options }: Props = $props();

  const { L, map } = getLeaflet('LayersControl');
  const control = untrack(() => new L.Control.Layers(undefined, undefined, withoutUndefined({ ...options })));
  setLayersControl(control);

  // Leaflet leaves it behind when the control goes
  const removeHandler = () => void map.off('click', control.collapse, control);
  follow(
    () => options.position,
    (position) => {
      if (position && position !== control.getPosition()) control.setPosition(position);
    }
  );
  follow(
    () => options.collapsed ?? true,
    (collapsed) => {
      if (collapsed === control.options.collapsed) return;
      control.options.collapsed = collapsed;
      // Leaflet reads the option only when the control comes to the map
      control.remove();
      removeHandler();
      control.addTo(map);
    }
  );
  place(control, map, (exists) => {
    layersControl = exists ? control : undefined;
    if (!exists) removeHandler();
  });
</script>

{@render children?.()}
