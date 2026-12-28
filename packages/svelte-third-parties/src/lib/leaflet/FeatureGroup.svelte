<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack, type Snippet } from 'svelte';
  import { getLeaflet, getPathOptions, setContainer, setOverlay, setPathOptions } from './context.js';
  import { followLayer, place, withoutUndefined, type LayerProps } from './layer.svelte.js';

  interface Props extends Omit<Leaflet.LayerOptions, 'attribution'>, LayerProps {
    /** The [look](https://leafletjs.com/reference.html#path) of the shapes in the group, which their own options can change. */
    pathOptions?: Leaflet.PathOptions;
    /** The layers of the group. A `Popup` and a `Tooltip` directly in it belong to each of them. */
    children?: Snippet;
    /** The [group](https://leafletjs.com/reference.html#featuregroup), for `bind:featureGroup`. */
    featureGroup?: Leaflet.FeatureGroup;
  }

  let { pathOptions, attribution, eventHandlers, children, featureGroup = $bindable(), ...options }: Props = $props();

  const { L, map, container, pane } = getLeaflet('FeatureGroup');
  const group = getPathOptions();
  const layer = untrack(
    () => new L.FeatureGroup([], withoutUndefined<Leaflet.LayerOptions>({ pane }, { ...options, attribution }))
  );
  setContainer(layer);
  setOverlay(layer);
  setPathOptions(() => withoutUndefined(group?.(), pathOptions));

  followLayer(layer, map, () => ({ eventHandlers, attribution }));
  place(layer, container, (exists) => (featureGroup = exists ? layer : undefined));
</script>

{@render children?.()}
