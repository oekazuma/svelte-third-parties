import { getContext, setContext } from 'svelte';
import type { SvelteMap } from 'svelte/reactivity';

interface Provider {
  load: () => Promise<google.maps.MapsLibrary>;
  fail: (error: unknown) => void;
  /** Whether Google has rejected the key. From then on the methods of its objects do nothing and return nothing. */
  readonly rejected: boolean;
  /** The maps by the `id` of their component, which a single map does not need. */
  maps: SvelteMap<string | undefined, google.maps.Map>;
}

interface CurrentMap {
  readonly current: google.maps.Map | undefined;
}

const PROVIDER = Symbol('google-maps-provider');
const MAP = Symbol('google-maps-map');

export const setProvider = (provider: Provider) => setContext(PROVIDER, provider);

export function getProvider(name: string): Provider {
  const provider = getContext<Provider | undefined>(PROVIDER);
  if (!provider) throw new Error(`svelte-third-parties: ${name} has to be inside of APIProvider`);
  return provider;
}

export const setMap = (map: CurrentMap) => setContext(MAP, map);

/**
 * Gives access to the [map](https://developers.google.com/maps/documentation/javascript/reference/map#Map) as `current`, which is `undefined` until the map exists.
 * Call it during the initialization of a component inside of `APIProvider`. Without an `id` it finds the map around the component first.
 */
export function useMap(id?: string): CurrentMap {
  const parent = getContext<CurrentMap | undefined>(MAP);
  if (parent && id === undefined) return parent;
  const { maps } = getProvider('useMap');
  return {
    get current() {
      return maps.get(id);
    }
  };
}
