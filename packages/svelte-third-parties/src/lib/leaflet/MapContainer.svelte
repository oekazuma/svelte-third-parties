<script lang="ts">
  import 'leaflet/dist/leaflet.css';
  import type * as Leaflet from 'leaflet';
  import { onMount, untrack, type Snippet } from 'svelte';
  import { whenNear } from '../load-script.js';
  import { setLeaflet } from './context.js';
  import { follow, listen, withoutUndefined } from './layer.svelte.js';
  import { loadLeaflet } from './load.js';

  interface Props extends Omit<Leaflet.MapOptions, 'crs'> {
    /** The map moves there each time the value changes. */
    center?: Leaflet.LatLngExpression;
    /** The map zooms each time the value changes. */
    zoom?: number;
    /** The area to show in place of `center` and `zoom`. The map moves there each time the value changes. */
    bounds?: Leaflet.LatLngBoundsExpression;
    boundsOptions?: Leaflet.FitBoundsOptions;
    /** A [coordinate system](https://leafletjs.com/reference.html#crs), or the name of one in `L.CRS`, such as `Simple`. */
    crs?: Leaflet.CRS | keyof typeof Leaflet.CRS;
    /** Handlers for the [events of the map](https://leafletjs.com/reference.html#map-event), by their names. */
    eventHandlers?: Leaflet.LeafletEventHandlerFnMap;
    /** Runs when the map shows a place for the first time. */
    whenReady?: () => void;
    /** `lazy`, the default, loads the map when it comes near the viewport. Use `eager` when the map is above the fold. */
    loading?: 'lazy' | 'eager';
    /** Shown until the map exists. */
    placeholder?: Snippet;
    /** Rendered when the map exists. */
    children?: Snippet;
    id?: string;
    class?: string;
    /** The map fills its parent by default, so give it or its parent a height. */
    style?: string;
    /** The name of the map for screen readers. */
    'aria-label'?: string;
    /** The [map](https://leafletjs.com/reference.html#map), for `bind:map`. */
    map?: Leaflet.Map;
  }

  let {
    center,
    zoom,
    bounds,
    boundsOptions,
    crs,
    eventHandlers,
    whenReady,
    loading = 'lazy',
    placeholder,
    children,
    id,
    class: className = '',
    style,
    'aria-label': label,
    map = $bindable(),
    ...options
  }: Props = $props();

  let element: HTMLElement;
  let L: typeof Leaflet;
  let created: Leaflet.Map | undefined;
  let ready = $state(false);
  // Before that `getCenter` throws, also when there is a zoom already
  let hasView = false;

  setLeaflet({
    get L() {
      return L;
    },
    get map() {
      return created!;
    }
  });

  onMount(() => {
    let removed = false;
    let frame = 0;
    // Leaflet itself only looks at the size of the window. In the next frame, because Safari reports an error when the
    // size of an observed element changes in between.
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => created?.invalidateSize({ debounceMoveend: true }));
    });

    const load = async () => {
      L = await loadLeaflet();
      if (removed) return;
      created = new L.Map(element, withoutUndefined({ ...options, crs: typeof crs === 'string' ? L.CRS[crs] : crs }));
      map = created;
      created.whenReady(() => (hasView = true));
      // Before the map shows a place, which is the `load` event
      listenToMap(eventHandlers);
      if (whenReady) created.whenReady(whenReady);
      if (center && zoom !== undefined) created.setView(center, zoom);
      else if (bounds) created.fitBounds(bounds, boundsOptions);
      ready = true;
      if (options.trackResize !== false) observer.observe(element);
    };

    const cancel = loading === 'eager' ? void load() : whenNear(element, load);
    return () => {
      removed = true;
      cancel?.();
      observer.disconnect();
      cancelAnimationFrame(frame);
      created?.remove();
      map = undefined;
    };
  });

  let stopListening: (() => void) | undefined;
  function listenToMap(handlers: Props['eventHandlers']) {
    if (!created) return;
    stopListening?.();
    stopListening = listen(created, handlers);
  }
  follow(() => eventHandlers, listenToMap);

  const lat = $derived(center && ('lat' in center ? center.lat : center[0]));
  const lng = $derived(center && ('lng' in center ? center.lng : center[1]));
  let last: { lat?: number; lng?: number; zoom?: number } = {};

  // Together, because Leaflet stops the movement to a new center when a new zoom comes separately. A value that has not
  // changed leaves the visitor where they are, and one that the map already has is skipped, so that a handler can write
  // the place of the map to the props.
  follow(
    () => ({ lat, lng, zoom }),
    (next) => {
      const former = last;
      last = next;
      if (!created) return;
      const now = hasView ? { ...created.getCenter(), zoom: created.getZoom() } : undefined;
      const moved = next.lat !== former.lat || next.lng !== former.lng;
      const target = (moved && next.lat !== undefined) || !now ? next : now;
      const level = next.zoom === former.zoom && now ? now.zoom : (next.zoom ?? created.getZoom());
      if (target.lat === undefined || target.lng === undefined || level === undefined) return;
      if (target.lat === now?.lat && target.lng === now.lng && level === now.zoom) return;
      created.setView([target.lat, target.lng], level);
    }
  );

  // As text, because a page may pass a new object with the same area
  const area = $derived(JSON.stringify(bounds));
  follow(
    () => area,
    () => {
      if (bounds) created?.fitBounds(bounds, boundsOptions);
    }
  );

  // Leaflet keeps classes of its own on the element, which Svelte would remove
  const firstClass = untrack(() => className);
  let lastClass = firstClass;
  const split = (value: string) => value.split(/\s+/).filter(Boolean);
  $effect(() => {
    if (className === lastClass) return;
    element.classList.remove(...split(lastClass));
    element.classList.add(...split(className));
    lastClass = className;
  });
</script>

<div bind:this={element} {id} class="map {firstClass}" {style} role={label && 'region'} aria-label={label}>
  {#if ready}
    {@render children?.()}
  {:else}
    {@render placeholder?.()}
  {/if}
</div>

<style>
  /* `:where` lets the page set the size */
  :where(.map) {
    position: relative;
    /* Leaflet uses a `z-index` of up to 1000, which would cover menus and dialogs of the page */
    isolation: isolate;
    height: 100%;
  }
</style>
