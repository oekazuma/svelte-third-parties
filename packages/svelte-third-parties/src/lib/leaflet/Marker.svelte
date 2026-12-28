<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack, type Snippet } from 'svelte';
  import { getLeaflet, setOverlay } from './context.js';
  import { follow, followLayer, place, withoutUndefined, type LayerProps } from './layer.svelte.js';

  interface Props extends Omit<Leaflet.MarkerOptions, 'icon' | 'attribution'>, LayerProps {
    position: Leaflet.LatLngExpression;
    /** An icon of Leaflet, the options for one, or a snippet, whose center comes to the position. */
    icon?: Leaflet.Icon<Leaflet.BaseIconOptions> | Leaflet.IconOptions | Leaflet.DivIconOptions | Snippet;
    /** A `Popup` and a `Tooltip` in it belong to the marker. */
    children?: Snippet;
    /** The [marker](https://leafletjs.com/reference.html#marker), for `bind:marker`. */
    marker?: Leaflet.Marker;
  }

  let {
    position,
    icon: givenIcon,
    draggable = false,
    opacity = 1,
    zIndexOffset = 0,
    attribution,
    eventHandlers,
    children,
    marker = $bindable(),
    ...options
  }: Props = $props();

  const { L, map, container, pane } = getLeaflet('Marker');
  const layer = untrack(
    () =>
      new L.Marker(
        position,
        withoutUndefined<Leaflet.MarkerOptions>({ pane }, { ...options, draggable, opacity, zIndexOffset, attribution })
      )
  );
  setOverlay(layer);

  // From the marker, because pages set their own default for all markers
  const defaultIcon = layer.options.icon;
  // `$derived` compares it: every prop counts as changed when a page spreads an object and replaces it, and a new icon
  // ends the dragging
  const icon = $derived(givenIcon);
  let content = $state.raw<HTMLElement>();
  let width = $state(0);
  let height = $state(0);

  const createIcon = () => {
    if (!icon) return defaultIcon;
    if (typeof icon === 'function') {
      // Without its default size, which is that of a small square
      return (
        content && new L.DivIcon({ html: content, className: 'svelte-third-parties-leaflet-icon', iconSize: undefined })
      );
    }
    if ('createIcon' in icon) return icon;
    return 'iconUrl' in icon ? new L.Icon(icon) : new L.DivIcon(icon);
  };

  followLayer(layer, map, () => ({ eventHandlers, attribution }));

  follow(createIcon, (icon) => {
    if (!icon || icon === layer.options.icon) return;
    const element = layer.getElement();
    // Leaflet uses the element again, with the size of the former icon
    if (element) Object.assign(element.style, { width: '', height: '', margin: '' });
    layer.setIcon(icon);

    // The new element has no listeners for the focus yet
    const tooltip = layer.getTooltip();
    if (!element || !tooltip || element === layer.getElement()) return;
    const open = tooltip.isOpen();
    layer.unbindTooltip().bindTooltip(tooltip);
    if (open) layer.openTooltip();
  });
  // Where the popup and the tooltip begin
  follow(
    () => (typeof icon === 'function' && content ? { width, height } : undefined),
    (size) => {
      if (!size) return;
      Object.assign(layer.options.icon!.options, {
        popupAnchor: [0, -size.height / 2],
        tooltipAnchor: [size.width / 2, 0]
      });
      layer.getPopup()?.update();
      layer.getTooltip()?.update();
    }
  );

  // Numbers, because a page may pass a new object with the same position
  const lat = $derived('lat' in position ? position.lat : position[0]);
  const lng = $derived('lng' in position ? position.lng : position[1]);
  follow(
    () => ({ lat, lng }),
    (next) => {
      const now = layer.getLatLng();
      // So that a handler can write the position of a dragged marker to the prop
      if (now.lat !== next.lat || now.lng !== next.lng) layer.setLatLng(next);
    }
  );

  follow(
    () => draggable,
    (draggable) => {
      // The option counts when the marker comes to the map, the handler exists only while it is there
      layer.options.draggable = draggable;
      if (draggable) layer.dragging?.enable();
      else layer.dragging?.disable();
    }
  );
  follow(
    () => opacity,
    (opacity) => void layer.setOpacity(opacity)
  );
  follow(
    () => zIndexOffset,
    (zIndexOffset) => void layer.setZIndexOffset(zIndexOffset)
  );
  place(layer, container, (exists) => (marker = exists ? layer : undefined));
</script>

{#if typeof icon === 'function'}
  <!-- Leaflet moves the inner element onto the map. The outer one stays, so that Svelte can still remove the component. -->
  <div hidden>
    <div bind:this={content} bind:offsetWidth={width} bind:offsetHeight={height}>{@render icon()}</div>
  </div>
{/if}
{@render children?.()}

<style>
  /* Apart from `transform`, which Leaflet sets */
  :global(.svelte-third-parties-leaflet-icon) {
    width: max-content;
    translate: -50% -50%;
  }
</style>
