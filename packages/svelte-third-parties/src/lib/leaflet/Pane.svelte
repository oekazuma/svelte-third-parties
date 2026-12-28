<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { getLeaflet, setPane } from './context.js';

  interface Props {
    /** A name that no other [pane](https://leafletjs.com/reference.html#map-pane) of the map has. */
    name: string;
    /** The name of the pane in which it lies. */
    pane?: string;
    class?: string;
    /** For example a `z-index`, which decides what the pane covers. */
    style?: string;
    /** The layers in the pane. */
    children?: Snippet;
  }

  let { name, pane, class: className = '', style = '', children }: Props = $props();

  const { map, pane: outer } = getLeaflet('Pane');
  // It stays when the component goes away. Leaflet keeps drawing the shapes of this name into the first element.
  const element = untrack(() => map.getPane(name) ?? map.createPane(name, map.getPane(pane ?? outer ?? 'mapPane')));
  setPane(untrack(() => name));

  $effect(() => {
    const classes = className.split(/\s+/).filter(Boolean);
    element.classList.add(...classes);
    return () => element.classList.remove(...classes);
  });
  $effect(() => {
    element.style.cssText = style;
  });
</script>

{@render children?.()}
