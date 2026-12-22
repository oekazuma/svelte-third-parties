<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { createInfoWindow, createSize } from './api.js';
  import { useMap } from './context.js';

  interface Props extends Omit<google.maps.InfoWindowOptions, 'content' | 'headerContent' | 'pixelOffset'> {
    /** The marker that the window belongs to, from its `bind:marker`. Without it the window needs a `position`. */
    anchor?: google.maps.marker.AdvancedMarkerElement | null;
    headerContent?: string | Snippet;
    /** Distance from the anchor in pixels, to the right and down. */
    pixelOffset?: [number, number];
    /** Moves the focus into the window when it opens. */
    shouldFocus?: boolean;
    /** Runs when the window closes, except when the component is removed. */
    onClose?: () => void;
    /** Runs when the visitor uses the close button. */
    onCloseClick?: () => void;
    children?: Snippet;
    /** For the element around `children`. */
    class?: string;
    /** For the element around `children`. */
    style?: string;
  }

  let {
    anchor,
    headerContent,
    pixelOffset,
    shouldFocus,
    onClose,
    onCloseClick,
    children,
    class: className,
    style,
    ...rest
  }: Props = $props();

  const map = useMap();

  let content: HTMLElement;
  let header = $state.raw<HTMLElement>();
  let infoWindow = $state.raw<google.maps.InfoWindow>();

  // The marker may not exist yet
  const placed = $derived(!!(anchor || rest.position));

  const getOptions = (): google.maps.InfoWindowOptions => ({
    ...rest,
    headerContent: typeof headerContent === 'string' ? headerContent : (header ?? null),
    pixelOffset: pixelOffset ? createSize(pixelOffset) : null
  });

  $effect(() => {
    if (!map.current || !placed) return;
    const created = createInfoWindow({ content, ...untrack(getOptions) });
    const listeners = [
      created.addListener('close', () => onClose?.()),
      created.addListener('closeclick', () => onCloseClick?.())
    ];
    created.open({ map: map.current, anchor, shouldFocus });
    infoWindow = created;
    return () => {
      infoWindow = undefined;
      listeners.forEach((listener) => listener.remove());
      created.close();
    };
  });

  $effect(() => infoWindow?.setOptions(getOptions()));
</script>

<!-- Google moves the inner elements into the window. The outer one stays, so that Svelte can still remove the component. -->
<div hidden>
  <div bind:this={content} class={className} {style}>{@render children?.()}</div>
  {#if typeof headerContent === 'function'}
    <div bind:this={header}>{@render headerContent()}</div>
  {/if}
</div>
