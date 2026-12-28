<script module lang="ts">
  import type { Snippet } from 'svelte';

  export interface ControlledLayerProps {
    /** The label, as HTML. */
    name: string;
    /** Whether the layer is on the map, until the visitor chooses. */
    checked?: boolean;
    /** One layer. Put several into a `LayerGroup`. */
    children?: Snippet;
  }
</script>

<script lang="ts">
  import type { Layer } from 'leaflet';
  import { untrack } from 'svelte';
  import { getLayersControl, getLeaflet, setContainer } from './context.js';
  import { follow } from './layer.svelte.js';

  let {
    name,
    checked = false,
    children,
    add
  }: ControlledLayerProps & { add: 'addBaseLayer' | 'addOverlay' } = $props();

  const { map } = getLeaflet('LayersControl');
  const control = getLayersControl(
    untrack(() => (add === 'addOverlay' ? 'LayersControl.Overlay' : 'LayersControl.BaseLayer'))
  );

  let layer: Layer | undefined;
  let visible = untrack(() => checked);
  setContainer({
    addLayer(added: Layer) {
      // The former one is still there while the content of its popup fades out
      if (layer) visible = map.hasLayer(layer);
      layer = added;
      control[add](added, name);
      if (visible) map.addLayer(added);
    },
    removeLayer(removed: Layer) {
      if (layer === removed) {
        // For the layer that comes in its place
        visible = map.hasLayer(removed);
        layer = undefined;
      }
      control.removeLayer(removed);
      map.removeLayer(removed);
    }
  });

  follow(
    () => checked,
    (checked) => {
      if (!layer) visible = checked;
      else if (checked) map.addLayer(layer);
      else map.removeLayer(layer);
    }
  );
</script>

{@render children?.()}
