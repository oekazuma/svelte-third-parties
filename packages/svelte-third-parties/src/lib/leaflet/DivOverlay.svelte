<script lang="ts">
  import type * as Leaflet from 'leaflet';
  import { untrack, type Snippet } from 'svelte';
  import { getLeaflet } from './context.js';
  import { follow, followLayer, type LayerProps } from './layer.svelte.js';

  interface Props extends LayerProps {
    overlay: Leaflet.Popup | Leaflet.Tooltip;
    /** Binds it to the layer around it, and returns the function that undoes this. Without one it opens at `position`. */
    attach?: () => () => void;
    position?: Leaflet.LatLngExpression;
    children?: Snippet;
  }

  let { overlay, attach, position, eventHandlers, attribution, children }: Props = $props();

  const { map } = getLeaflet('Popup');
  let content: HTMLElement;
  let open = $state(false);

  followLayer(
    untrack(() => overlay),
    map,
    () => ({ eventHandlers, attribution })
  );

  $effect(() =>
    untrack(() => {
      let timer: ReturnType<typeof setTimeout>;
      let frame = 0;
      const update = () => {
        cancelAnimationFrame(frame);
        // In the next frame, because Safari reports an error when the size of an observed element changes in between
        frame = requestAnimationFrame(() => overlay.update());
      };
      const sizes = new ResizeObserver(update);
      const changes = new MutationObserver(update);

      const show = () => {
        clearTimeout(timer);
        if (!children) return;
        // Not with `setContent`: Leaflet would take the content out and put it back at each update, and the element in it
        // would lose the focus
        const element = overlay.getElement()!;
        (element.querySelector('.leaflet-popup-content') ?? element).append(content);
        open = true;
        sizes.observe(content);
        changes.observe(content, { childList: true, characterData: true, subtree: true });
      };
      const stop = () => {
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        sizes.disconnect();
        changes.disconnect();
      };
      const hide = () => {
        stop();
        // Leaflet fades it out for 200 milliseconds
        timer = setTimeout(() => (open = overlay.isOpen()), 200);
      };

      overlay.on({ add: show, remove: hide });
      const detach = attach?.();
      return () => {
        overlay.off({ add: show, remove: hide });
        stop();
        detach?.();
        overlay.remove();
      };
    })
  );

  const lat = $derived(position && ('lat' in position ? position.lat : position[0]));
  const lng = $derived(position && ('lng' in position ? position.lng : position[1]));
  follow(
    () => ({ lat, lng }),
    ({ lat, lng }) => {
      if (!attach && lat !== undefined && lng !== undefined) overlay.setLatLng([lat, lng]).openOn(map);
    }
  );

  // With the content, and before the browser draws it
  follow(
    () => open,
    (open) => {
      if (open) overlay.update();
    }
  );
</script>

<!-- The inner element moves onto the map. The outer one stays, so that Svelte can still remove the component. -->
<div hidden>
  <div bind:this={content} class="content">
    {#if open}{@render children?.()}{/if}
  </div>
</div>

<style>
  .content {
    display: flow-root;
  }
</style>
