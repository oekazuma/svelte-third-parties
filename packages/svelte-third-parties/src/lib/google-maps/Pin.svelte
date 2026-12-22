<script lang="ts">
  import { importMarker } from './api.js';
  import { getProvider, useMap } from './context.js';

  type Props = Pick<
    google.maps.marker.PinElementOptions,
    'background' | 'borderColor' | 'glyphColor' | 'glyphSrc' | 'glyphText' | 'scale'
  >;

  let { ...options }: Props = $props();

  const provider = getProvider('Pin');
  const map = useMap();
  const ready = $derived(!!map.current);

  let element: HTMLElement;

  $effect(() => {
    if (!ready) return;
    const current = { ...options };
    let pin: HTMLElement | undefined;
    let removed = false;
    importMarker().then(({ PinElement }) => {
      if (removed) return;
      pin = new PinElement(current);
      // Svelte renders nothing in this element
      // eslint-disable-next-line svelte/no-dom-manipulating
      element.append(pin);
    }, provider.fail);
    return () => {
      removed = true;
      pin?.remove();
    };
  });
</script>

<div bind:this={element}></div>
