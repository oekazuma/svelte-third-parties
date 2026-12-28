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

  const { L, pane } = getLeaflet('Tooltip');
  const parent = getOverlay();
  const overlay = untrack(
    () => new L.Tooltip(withoutUndefined<Leaflet.TooltipOptions & LayerProps>({ pane }, { ...options, attribution }))
  );
  const attach =
    parent &&
    (() => {
      parent.bindTooltip(overlay);
      return () => {
        if (parent.getTooltip() === overlay) parent.unbindTooltip();
      };
    });

  $effect(() => {
    tooltip = overlay;
    return () => (tooltip = undefined);
  });
</script>

<DivOverlay {overlay} {attach} {position} {eventHandlers} {attribution} {children} />
