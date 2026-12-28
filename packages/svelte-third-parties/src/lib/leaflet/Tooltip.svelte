<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack, type Snippet } from 'svelte';
  import { getLeaflet, getOverlay } from './context.js';
  import DivOverlay from './DivOverlay.svelte';
  import { withoutUndefined, type LayerProps } from './layer.svelte.js';

  interface Props extends Omit<Leaflet.TooltipOptions, 'attribution'>, LayerProps {
    /** Where the tooltip opens when it is not in another layer, each time the value changes. */
    position?: Leaflet.LatLngExpression;
    /** Rendered while the tooltip is open. */
    children?: Snippet;
    /** The [tooltip](https://leafletjs.com/reference.html#tooltip), for `bind:tooltip`. */
    tooltip?: Leaflet.Tooltip;
  }

  let { position, eventHandlers, attribution, children, tooltip = $bindable(), ...options }: Props = $props();

  const { L, map, pane } = getLeaflet('Tooltip');
  const parent = getOverlay();
  const overlay = untrack(
    () => new L.Tooltip(withoutUndefined<Leaflet.TooltipOptions & LayerProps>({ pane }, { ...options, attribution }))
  );
  const attach =
    parent &&
    (() => {
      parent.bindTooltip(overlay);

      // In a group Leaflet opens a permanent one only when a layer is there already, and does not move it later
      let waits = false;
      const openAgain = () => {
        if (waits || !options.permanent || !map.hasLayer(parent)) return;
        waits = true;
        queueMicrotask(() => {
          waits = false;
          if (parent.getTooltip() === overlay) parent.unbindTooltip().bindTooltip(overlay);
        });
      };
      parent.on('layeradd layerremove', openAgain);

      return () => {
        parent.off('layeradd layerremove', openAgain);
        if (parent.getTooltip() === overlay) parent.unbindTooltip();
      };
    });

  $effect(() => {
    tooltip = overlay;
    return () => (tooltip = undefined);
  });
</script>

<DivOverlay {overlay} {attach} {position} {eventHandlers} {attribution} {children} />
