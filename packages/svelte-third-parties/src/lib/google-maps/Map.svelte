<script lang="ts">
  import { onMount, untrack, type Snippet } from 'svelte';
  import { whenNear } from '../load-script.js';
  import { removeListeners } from './api.js';
  import { getProvider, setMap } from './context.js';
  import { eventTypes, listen, type MapEventProps } from './map-events.js';

  type Position = google.maps.LatLng | google.maps.LatLngLiteral;

  interface Props
    extends
      Omit<google.maps.MapOptions, 'center' | 'zoom' | 'heading' | 'tilt' | 'colorScheme' | 'renderingType'>,
      MapEventProps {
    /** Tells several maps apart in `useMap`, and is the `id` of the element. */
    id?: string;
    /** The map moves there each time the value changes. */
    center?: Position;
    /** The map zooms each time the value changes. */
    zoom?: number;
    heading?: number;
    tilt?: number;
    /** Where the map starts. Later changes have no effect. */
    defaultCenter?: Position;
    defaultZoom?: number;
    defaultHeading?: number;
    defaultTilt?: number;
    /** The area to show at the start, in place of `defaultCenter` and `defaultZoom`. */
    defaultBounds?: google.maps.LatLngBoundsLiteral & { padding?: number | google.maps.Padding };
    /** A change creates the map again, as a change of `mapId` and `renderingType` does. */
    colorScheme?: `${google.maps.ColorScheme}`;
    renderingType?: `${google.maps.RenderingType}`;
    /** `lazy`, the default, loads the map when it comes near the viewport. Use `eager` when the map is above the fold. */
    loading?: 'lazy' | 'eager';
    /** Shown until the map exists, also when it fails to load and when Google does not accept the key. */
    placeholder?: Snippet;
    /** Rendered when the map exists. */
    children?: Snippet;
    class?: string;
    /** The map fills its parent by default, so give it or its parent a height. */
    style?: string;
  }

  let {
    id,
    center,
    zoom,
    heading,
    tilt,
    defaultCenter = { lat: 0, lng: 0 },
    defaultZoom = 2,
    defaultHeading,
    defaultTilt,
    defaultBounds,
    mapId,
    colorScheme,
    renderingType,
    loading = 'lazy',
    placeholder,
    children,
    class: className = '',
    style,
    ...rest
  }: Props = $props();

  const provider = getProvider('Map');

  let element: HTMLElement;
  let library = $state.raw<google.maps.MapsLibrary>();
  let map = $state.raw<google.maps.Map>();

  setMap({
    get current() {
      return map;
    }
  });

  onMount(() => {
    let removed = false;
    const load = () =>
      provider.load('maps').then(
        (result) => {
          if (!removed) library = result;
        },
        // The provider reports it
        () => {}
      );

    const cancel = loading === 'eager' ? void load() : whenNear(element, load);
    return () => {
      removed = true;
      cancel?.();
    };
  });

  // Without `bounds`, which a page passes when it spreads the detail of `onCameraChanged`: Google would take it over as
  // the bounds of the map
  const options = $derived(
    Object.fromEntries(Object.entries(rest).filter(([name]) => name !== 'bounds' && !(name in eventTypes)))
  ) as google.maps.MapOptions;

  // As text, because every prop counts as changed when a page spreads an object and replaces it, as with the camera.
  // Google charges for each new map.
  const fixed = $derived(JSON.stringify({ mapId, colorScheme, renderingType }));

  /** Where the previous map was, when a map takes its place. */
  let lastCamera: google.maps.MapOptions | undefined;

  $effect(() => {
    // Nothing in the map may use the API of a rejected key, so the map goes away
    if (!library || provider.rejected) return;
    const fixedOptions = JSON.parse(fixed) as google.maps.MapOptions;
    const { Map } = library;

    return untrack(() => {
      const camera = lastCamera ?? {
        center: center ?? defaultCenter,
        zoom: zoom ?? defaultZoom,
        heading: heading ?? defaultHeading,
        tilt: tilt ?? defaultTilt
      };
      const container = document.createElement('div');
      container.style.height = '100%';
      // Google fills an element that Svelte does not know, and a new map gets a new one
      // eslint-disable-next-line svelte/no-dom-manipulating
      element.prepend(container);

      const created = new Map(
        container,
        Object.fromEntries(
          Object.entries({ ...options, ...camera, ...fixedOptions }).filter(([, value]) => value !== undefined)
        )
      );
      const area = lastCamera || center ? undefined : defaultBounds;
      if (area) {
        const { padding, ...bounds } = area;
        created.fitBounds(bounds, padding);
      }

      // Google drops the heading and rounds the zoom of a new vector map, and accepts both only right after
      // `renderingtype_changed`. That is one change of each. After another one, the value comes from the visitor or the
      // page, and stays.
      const changes = { heading: 0, zoom: 0 };
      created.addListener('heading_changed', () => changes.heading++);
      created.addListener('zoom_changed', () => changes.zoom++);
      const drawn = created.addListener('renderingtype_changed', () => {
        drawn.remove();
        setTimeout(() => {
          if (map !== created || created.getRenderingType() !== 'VECTOR') return;
          const { heading, zoom } = camera;
          const turn = heading && !created.getHeading() && changes.heading < 2;
          const scale = zoom && !area && created.getZoom() === Math.round(zoom) && changes.zoom < 2;
          // In one call, because it runs handlers of the page, and what they do with the camera has to come last
          if (turn || scale) created.moveCamera({ ...(turn && { heading }), ...(scale && { zoom }) });
        });
      });

      map = created;

      return () => {
        map = undefined;
        container.remove();
        if (provider.rejected) return;
        lastCamera = {
          center: created.getCenter(),
          zoom: created.getZoom(),
          heading: created.getHeading(),
          tilt: created.getTilt()
        };
        removeListeners(created);
      };
    });
  });

  $effect(() => {
    if (!map) return;
    const [name, current] = [id, map];
    provider.maps.set(name, current);
    return () => {
      if (provider.maps.get(name) === current) provider.maps.delete(name);
    };
  });

  $effect(() => map && listen(map, rest));

  /** For the effects that apply a change of a prop. A new map starts with the props it needs. */
  const getMap = () => untrack(() => map);

  // Only the options that changed, because the visitor may have changed others, such as the map type.
  let lastOptions: Record<string, unknown> = {};
  $effect(() => {
    const changed = Object.entries(options).filter(([name, value]) => value !== lastOptions[name]);
    lastOptions = { ...options };
    getMap()?.setOptions(Object.fromEntries(changed));
  });

  const target = $derived(center && ('toJSON' in center ? center.toJSON() : center));
  const lat = $derived(target?.lat);
  const lng = $derived(target?.lng);

  // One effect for each value: a new `zoom` must not bring back the `center` that the visitor has left.
  // They skip a value that the map already has, so that a handler can write the camera back to the props.
  $effect(() => {
    if (lat === undefined || lng === undefined) return;
    const now = getMap()?.getCenter();
    if (now?.lat() !== lat || now.lng() !== lng) getMap()?.moveCamera({ center: { lat, lng } });
  });
  $effect(() => {
    if (zoom !== undefined && getMap()?.getZoom() !== zoom) getMap()?.moveCamera({ zoom });
  });
  $effect(() => {
    if (heading !== undefined && getMap()?.getHeading() !== heading) getMap()?.moveCamera({ heading });
  });
  $effect(() => {
    if (tilt !== undefined && getMap()?.getTilt() !== tilt) getMap()?.moveCamera({ tilt });
  });
</script>

<div bind:this={element} {id} class="map {className}" {style}>
  {#if map}
    {@render children?.()}
  {:else}
    {@render placeholder?.()}
  {/if}
</div>

<style>
  /* `:where` lets a class of the page set the size */
  :where(.map) {
    position: relative;
    width: 100%;
    height: 100%;
  }
</style>
