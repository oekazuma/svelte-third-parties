<script lang="ts">
  import type { Snippet } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import { importLibrary, loadMapsApi, onKeyRejected, type ApiOptions } from './api.js';
  import { setProvider } from './context.js';

  interface Props extends ApiOptions {
    /** Nonce for the script element. */
    nonce?: string;
    /** Runs when the API has loaded, which the first component that needs it causes. */
    onLoad?: () => void;
    /** Runs when the API fails to load, when Google does not accept the key, and when it refuses to look for places. */
    onError?: (error: unknown) => void;
    children?: Snippet;
  }

  let { nonce, onLoad, onError, children, ...options }: Props = $props();

  let ready: Promise<void> | undefined;
  let loaded = false;

  let rejected = $state(false);

  const fail = (error: unknown) => onError?.(error);

  setProvider({
    maps: new SvelteMap(),
    fail,
    get rejected() {
      return rejected;
    },
    load(name) {
      if (!ready) {
        ready = loadMapsApi(options, nonce);
        ready.catch((error: unknown) => {
          ready = undefined;
          fail(error);
        });
      }
      return ready.then(async () => {
        try {
          const library = await importLibrary(name);
          // Not before the first library, because a handler may use classes such as `google.maps.LatLng`
          if (!loaded) queueMicrotask(() => onLoad?.());
          loaded = true;
          return library;
        } catch (error) {
          fail(error);
          throw error;
        }
      });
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
