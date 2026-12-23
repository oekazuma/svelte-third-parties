<script lang="ts">
  import type { Snippet } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import { loadMapsApi, onKeyRejected, type ApiOptions } from './api.js';
  import { setProvider } from './context.js';

  interface Props extends ApiOptions {
    /** Nonce for the script element. */
    nonce?: string;
    /** Runs when the API has loaded, which the first map causes. */
    onLoad?: () => void;
    /** Runs when the API fails to load and when Google does not accept the key. */
    onError?: (error: unknown) => void;
    children?: Snippet;
  }

  let { nonce, onLoad, onError, children, ...options }: Props = $props();

  let library: Promise<google.maps.MapsLibrary> | undefined;

  let rejected = $state(false);

  const fail = (error: unknown) => onError?.(error);

  setProvider({
    maps: new SvelteMap(),
    fail,
    get rejected() {
      return rejected;
    },
    load() {
      if (!library) {
        library = loadMapsApi(options, nonce);
        library.then(
          () => onLoad?.(),
          (error: unknown) => {
            library = undefined;
            fail(error);
          }
        );
      }
      return library;
    }
  });

  $effect(() =>
    onKeyRejected((error) => {
      rejected = true;
      fail(error);
    })
  );
</script>

{@render children?.()}
