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

  const { map, container } = getLeaflet('Popup');
  let content: HTMLElement;
  let isInGroup = false;
  let open = $state(false);

  followLayer(
    untrack(() => overlay),
    map,
    () => ({ eventHandlers, attribution })
  );

  $effect(() =>
    untrack(() => {
      let timer: ReturnType<typeof setTimeout>;
      const show = () => {
        clearTimeout(timer);
        open = true;
      };
      const hide = () => {
        // Leaflet fades it out for 200 milliseconds
        timer = setTimeout(() => (open = overlay.isOpen()), 200);
      };

      overlay.on({ add: show, remove: hide });
      const detach = attach?.();
      return () => {
        overlay.off({ add: show, remove: hide });
        clearTimeout(timer);
        detach?.();
        if (isInGroup) container.removeLayer(overlay);
        overlay.remove();
      };
    })
  );

  // Without children the page can still use `setContent`
  const filled = $derived(open && !!children);
  // Before Svelte renders the children, which would otherwise start in a hidden element
  $effect.pre(() => {
    if (!filled) return;
    // Not with `setContent`: Leaflet would take the content out and put it back at each update, and the element in it
    // would lose the focus
    const element = untrack(() => overlay).getElement()!;
    (element.querySelector('.leaflet-popup-content') ?? element).append(content);

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      // In the next frame, because Safari reports an error when the size of an observed element changes in between
      frame = requestAnimationFrame(() => overlay.update());
    };
    const sizes = new ResizeObserver(update);
    const changes = new MutationObserver(update);
    sizes.observe(content);
    changes.observe(content, { childList: true, characterData: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      changes.disconnect();
    };
  });

  const lat = $derived(position && ('lat' in position ? position.lat : position[0]));
  const lng = $derived(position && ('lng' in position ? position.lng : position[1]));
  follow(
    () => ({ lat, lng }),
    ({ lat, lng }) => {
      if (attach || lat === undefined || lng === undefined) return;
      overlay.setLatLng([lat, lng]);
      if (container === map) overlay.openOn(map);
      else if (!isInGroup) {
        // It shows and hides together with the group
        isInGroup = true;
        container.addLayer(overlay);
      } else if (map.hasLayer(container as Leaflet.LayerGroup)) map.addLayer(overlay);
    }
  );

  // With the content, and before the browser draws it
  follow(
    () => filled,
    (filled) => {
      if (filled) overlay.update();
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
