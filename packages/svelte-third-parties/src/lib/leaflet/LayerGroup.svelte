<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack, type Snippet } from 'svelte';
  import { getLeaflet, setContainer } from './context.js';
  import { followLayer, place, withoutUndefined, type LayerProps } from './layer.svelte.js';

  interface Props extends Omit<Leaflet.LayerOptions, 'attribution'>, LayerProps {
    /** The layers of the group. */
    children?: Snippet;
    /** The [group](https://leafletjs.com/reference.html#layergroup), for `bind:layerGroup`. */
    layerGroup?: Leaflet.LayerGroup;
  }

  let { attribution, eventHandlers, children, layerGroup = $bindable(), ...options }: Props = $props();

  const { L, map, container, pane } = getLeaflet('LayerGroup');
  const layer = untrack(
    () => new L.LayerGroup([], withoutUndefined<Leaflet.LayerOptions>({ pane }, { ...options, attribution }))
  );
  setContainer(layer);

  followLayer(layer, map, () => ({ eventHandlers, attribution }));
  place(layer, container, (exists) => (layerGroup = exists ? layer : undefined));
</script>

{@render children?.()}
