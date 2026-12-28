<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack, type Snippet } from 'svelte';
  import { getLeaflet, getOverlay } from './context.js';
  import DivOverlay from './DivOverlay.svelte';
  import { withoutUndefined, type LayerProps } from './layer.svelte.js';

  interface Props extends Omit<Leaflet.PopupOptions, 'attribution'>, LayerProps {
    /** Where the popup opens when it is not in another layer, each time the value changes. */
    position?: Leaflet.LatLngExpression;
    /** Rendered while the popup is open. */
    children?: Snippet;
    /** The [popup](https://leafletjs.com/reference.html#popup), for `bind:popup`. */
    popup?: Leaflet.Popup;
  }

  let { position, eventHandlers, attribution, children, popup = $bindable(), ...options }: Props = $props();

  const { L, pane } = getLeaflet('Popup');
  const parent = getOverlay();
  const overlay = untrack(
    () => new L.Popup(withoutUndefined<Leaflet.PopupOptions & LayerProps>({ pane }, { ...options, attribution }))
  );
  const attach =
    parent &&
    (() => {
      parent.bindPopup(overlay);
      return () => {
        if (parent.getPopup() === overlay) parent.unbindPopup();
      };
    });

  $effect(() => {
    popup = overlay;
    return () => (popup = undefined);
  });
</script>

<DivOverlay {overlay} {attach} {position} {eventHandlers} {attribution} {children} />
