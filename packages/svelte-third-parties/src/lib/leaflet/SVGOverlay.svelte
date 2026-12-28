<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack } from 'svelte';
  import type { SVGAttributes } from 'svelte/elements';
  import { getLeaflet } from './context.js';
  import { followImage, getImageOptions, type ImageProps } from './image.svelte.js';
  import { place } from './layer.svelte.js';

  interface Props extends ImageProps {
    /** Attributes for the `<svg>` around the children, such as `viewBox`. */
    attributes?: SVGAttributes<SVGSVGElement>;
    /** The [layer](https://leafletjs.com/reference.html#svgoverlay), for `bind:svgOverlay`. */
    svgOverlay?: Leaflet.SVGOverlay;
  }

  let { attributes, svgOverlay = $bindable(), children, ...props }: Props = $props();

  const { L, map, container, pane } = getLeaflet('SVGOverlay');
  let svg: SVGSVGElement;

  // Leaflet needs the element from the start
  $effect(() =>
    untrack(() => {
      const layer = new L.SVGOverlay(svg, props.bounds, getImageOptions(props, pane));
      followImage(layer, map, () => props);
      place(layer, container, (exists) => (svgOverlay = exists ? layer : undefined));
    })
  );
</script>

<!--
  Leaflet moves the outer `<svg>` onto the map. The `<div>` stays, so that Svelte can still remove the component. The page
  gets an `<svg>` of its own, because Leaflet writes the size, the place and its classes into the other one.
-->
<div hidden>
  <svg bind:this={svg}><svg {...attributes}>{@render children?.()}</svg></svg>
</div>
