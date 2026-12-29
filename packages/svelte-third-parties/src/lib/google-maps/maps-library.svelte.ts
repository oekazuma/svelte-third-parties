import { getProvider } from './context.js';

/**
 * Gives access to a [library](https://developers.google.com/maps/documentation/javascript/libraries) of the API as `current`, which is `undefined` until it has loaded. It loads the API also on a page without a map.
 * Call it during the initialization of a component inside of `APIProvider`.
 */
export function useMapsLibrary<Name extends keyof google.maps.ImportLibraryMap>(
  name: Name
): { readonly current: google.maps.ImportLibraryMap[Name] | undefined } {
  const provider = getProvider('useMapsLibrary');
  let library = $state.raw<google.maps.ImportLibraryMap[Name]>();

  $effect(() => {
    let removed = false;
    provider.load(name).then(
      (result) => {
        if (!removed) library = result;
      },
      // The provider reports it
      () => {}
    );
    return () => (removed = true);
  });

  return {
    get current() {
      return library;
    }
  };
}
