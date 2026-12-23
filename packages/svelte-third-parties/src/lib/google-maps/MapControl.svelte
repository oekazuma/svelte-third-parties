<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ControlPosition } from './control-position.js';
  import { useMap } from './context.js';

  interface Props {
    /** One of the `ControlPosition` constants. */
    position: ControlPosition;
    children?: Snippet;
    /** For the element around `children`. */
    class?: string;
    /** For the element around `children`. */
    style?: string;
  }

  let { position, children, class: className, style }: Props = $props();

  const map = useMap();

  let element: HTMLElement;

  $effect(() => {
    const controls = map.current?.controls[position];
    if (!controls) return;
    controls.push(element);
    return () => {
      // Google leaves the list without its array when it does not accept the API key
      const index = controls.getArray()?.indexOf(element) ?? -1;
      if (index >= 0) controls.removeAt(index);
    };
  });
</script>

<!-- Google moves the inner element onto the map. The outer one stays, so that Svelte can still remove the component. -->
<div hidden>
  <div bind:this={element} class={className} {style}>{@render children?.()}</div>
</div>
