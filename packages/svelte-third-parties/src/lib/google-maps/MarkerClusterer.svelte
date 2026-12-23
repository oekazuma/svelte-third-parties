<script lang="ts">
  import type {
    Cluster,
    ClusterStats,
    MarkerClusterer as Clusterer,
    MarkerClustererOptions,
    SuperClusterOptions
  } from '@googlemaps/markerclusterer';
  import type { Snippet } from 'svelte';
  import { createClusterMarker } from './api.js';
  import { getProvider, setClusterer, useMap } from './context.js';

  type Marker = google.maps.marker.AdvancedMarkerElement;

  interface Props extends Pick<MarkerClustererOptions, 'renderer' | 'onClusterClick'> {
    /** Options of the algorithm, such as `radius` and `maxZoom`. */
    algorithmOptions?: SuperClusterOptions;
    /** The markers. Those that are close to each other become one cluster. */
    children?: Snippet;
    /** Shown in place of the default circle with the number of markers. */
    cluster?: Snippet<[cluster: Cluster, stats: ClusterStats]>;
    /** The [clusterer](https://googlemaps.github.io/js-markerclusterer/classes/MarkerClusterer.html), for `bind:clusterer`. */
    clusterer?: Clusterer;
  }

  let { children, cluster, algorithmOptions, renderer, onClusterClick, clusterer = $bindable() }: Props = $props();

  const provider = getProvider('MarkerClusterer');
  const map = useMap();

  // Not `clusterer`: the page may write to it.
  let current: Clusterer | undefined;
  let shown = $state.raw<{ cluster: Cluster; stats: ClusterStats; marker: Marker; content: HTMLElement }[]>([]);

  // Not reactive, or each marker would create the clusterer again.
  /* eslint-disable svelte/prefer-svelte-reactivity */
  const markers = new Set<Marker>();
  const changed = new Set<Marker>();
  /* eslint-enable svelte/prefer-svelte-reactivity */

  let scheduled = false;
  let dragged = $state.raw<Marker>();

  function redraw() {
    scheduled = false;
    // To take a marker out ends the dragging, so everything waits for `gmp-dragend`, unless the page removes the marker.
    if (dragged && markers.has(dragged)) return;
    dragged = undefined;
    if (current && !provider.rejected) {
      // Taken out and put back, because the library compares only the list of the markers and misses a new position.
      current.removeMarkers([...changed]);
      current.addMarkers([...changed].filter((marker) => markers.has(marker)));
    }
    changed.clear();
  }

  // One time for all markers that change together: each drawing goes through all of them.
  function change(marker: Marker) {
    changed.add(marker);
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(redraw);
  }

  setClusterer((marker) => {
    const start = () => (dragged = marker);
    const end = () => {
      dragged = undefined;
      change(marker);
    };
    marker.addEventListener('gmp-dragstart', start);
    marker.addEventListener('gmp-dragend', end);
    markers.add(marker);
    change(marker);
    return () => {
      marker.removeEventListener('gmp-dragstart', start);
      marker.removeEventListener('gmp-dragend', end);
      markers.delete(marker);
      change(marker);
    };
  });

  const ownRenderer: Props['renderer'] = {
    render(cluster, stats, map) {
      const content = document.createElement('div');
      const marker = createClusterMarker(map, cluster, content);
      shown = [...shown, { cluster, stats, marker, content }];
      return marker;
    }
  };

  // With the fields of the options, because the library reads them later, outside of the effect.
  const wanted = $derived({ algorithmOptions: { ...algorithmOptions }, renderer: cluster ? ownRenderer : renderer });

  // New settings need a new clusterer, which takes every marker off the map for a moment.
  let last: typeof wanted;
  const settings = $derived.by(() => {
    const next = wanted;
    return dragged ? last : (last = next);
  });

  // A new one for each map: the library draws nothing on a second one, because the markers are still the same.
  $effect(() => {
    if (!map.current) return;
    const options = { ...settings, map: map.current };
    let removed = false;
    import('@googlemaps/markerclusterer').then(({ MarkerClusterer, defaultOnClusterClickHandler }) => {
      if (removed) return;
      current = clusterer = new MarkerClusterer({
        ...options,
        markers: [...markers],
        onClusterClick: (...args) => (onClusterClick ?? defaultOnClusterClickHandler)(...args)
      });
      current.addListener('clusteringend', () =>
        // The library takes the old clusters from the map in the next frame, just before this.
        requestAnimationFrame(() => (shown = shown.filter(({ marker }) => marker.map)))
      );
    }, provider.fail);
    return () => {
      removed = true;
      if (!provider.rejected) current?.setMap(null);
      current = clusterer = undefined;
      shown = [];
    };
  });

  const moveTo = (node: HTMLElement, target: HTMLElement) => void target.append(node);
</script>

{@render children?.()}

{#if cluster}
  <!-- The inner element goes into the marker. The outer one stays, so that Svelte can still remove it. -->
  {#each shown as item (item)}
    <div hidden><div use:moveTo={item.content}>{@render cluster(item.cluster, item.stats)}</div></div>
  {/each}
{/if}
