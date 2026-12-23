<script lang="ts">
  import type { Snippet } from 'svelte';
  import { createDragEvent, importMarker } from './api.js';
  import { getClusterer, getProvider, useMap } from './context.js';

  type Marker = google.maps.marker.AdvancedMarkerElement;

  interface Props extends Pick<
    google.maps.marker.AdvancedMarkerElementOptions,
    'position' | 'title' | 'zIndex' | 'anchorLeft' | 'anchorTop'
  > {
    /** Lets the visitor drag the marker. On by default when there is a handler for dragging. */
    draggable?: boolean;
    /** Makes the marker a button. On by default when there is an `onClick`. */
    clickable?: boolean;
    collisionBehavior?: `${google.maps.CollisionBehavior}`;
    onClick?: (event: google.maps.marker.AdvancedMarkerClickEvent) => void;
    onDrag?: (event: google.maps.MapMouseEvent) => void;
    onDragStart?: (event: google.maps.MapMouseEvent) => void;
    onDragEnd?: (event: google.maps.MapMouseEvent) => void;
    onMouseEnter?: (event: MouseEvent) => void;
    onMouseLeave?: (event: MouseEvent) => void;
    onKeyDown?: (event: KeyboardEvent) => void;
    onKeyUp?: (event: KeyboardEvent) => void;
    /** Shown in place of the default pin. */
    children?: Snippet;
    /** For the element around `children`. */
    class?: string;
    /** For the element around `children`. */
    style?: string;
    /** The [marker](https://developers.google.com/maps/documentation/javascript/reference/advanced-markers#AdvancedMarkerElement), for `bind:marker`. An `InfoWindow` takes it as `anchor`. */
    marker?: Marker;
  }

  let {
    position,
    title,
    zIndex,
    anchorLeft,
    anchorTop,
    draggable,
    clickable,
    collisionBehavior,
    onClick,
    onDrag,
    onDragStart,
    onDragEnd,
    onMouseEnter,
    onMouseLeave,
    onKeyDown,
    onKeyUp,
    children,
    class: className,
    style,
    marker = $bindable()
  }: Props = $props();

  const provider = getProvider('AdvancedMarker');
  const map = useMap();
  const addToClusterer = getClusterer();

  // Not `marker`: the page may bind it to a variable that is not reactive.
  let element = $state.raw<Marker>();
  let content = $state.raw<HTMLElement>();

  // A map means that the API has loaded. Not the map itself, because the marker outlives a map that is created again.
  const ready = $derived(!!map.current);

  $effect(() => {
    if (!ready) return;
    let removed = false;
    let created: Marker | undefined;
    importMarker().then(({ AdvancedMarkerElement }) => {
      if (removed) return;
      created = new AdvancedMarkerElement();
      element = marker = created;
    }, provider.fail);
    return () => {
      removed = true;
      if (!created) return;
      created.map = null;
      element = marker = undefined;
    };
  });

  $effect(() => {
    if (element) element.content = content;
  });

  // Apart from the other properties, which must not take a marker back that the visitor has dragged.
  $effect(() => {
    if (element) element.position = position;
  });

  $effect(() => {
    if (!element) return;
    element.title = title ?? '';
    element.zIndex = zIndex;
    element.collisionBehavior = collisionBehavior as google.maps.CollisionBehavior | undefined;
    element.gmpDraggable = draggable ?? !!(onDrag || onDragStart || onDragEnd);
    element.gmpClickable = clickable ?? !!onClick;
    element.anchorLeft = anchorLeft;
    element.anchorTop = anchorTop;
  });

  $effect(() => {
    if (!element) return;
    const target = element;
    const controller = new AbortController();
    const forDrag = (handler: Props['onDrag']) =>
      handler && ((event: Event) => handler(createDragEvent(target, event)));
    const handlers = {
      'gmp-click': onClick,
      'gmp-dragstart': forDrag(onDragStart),
      'gmp-drag': forDrag(onDrag),
      'gmp-dragend': forDrag(onDragEnd),
      mouseenter: onMouseEnter,
      mouseleave: onMouseLeave,
      keydown: onKeyDown,
      keyup: onKeyUp
    };
    for (const [type, handler] of Object.entries(handlers)) {
      if (handler) target.addEventListener(type, handler as EventListener, { signal: controller.signal });
    }
    return () => controller.abort();
  });

  // The last effect, so that the marker is complete when it appears.
  $effect(() => {
    if (!element) return;
    if (!addToClusterer) {
      element.map = map.current;
      return;
    }
    // The clusterer puts the marker on the map, and has to know when it moves, also when only the content of `position` changes.
    void [position?.lat, position?.lng];
    return addToClusterer(element);
  });
</script>

{#if children}
  <!-- Google moves the inner element onto the map. The outer one stays, so that Svelte can still remove the component. -->
  <div hidden>
    <div bind:this={content} class={className} {style}>{@render children()}</div>
  </div>
{/if}
