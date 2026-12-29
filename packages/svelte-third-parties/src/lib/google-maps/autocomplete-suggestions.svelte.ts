import { untrack } from 'svelte';
import { getProvider } from './context.js';
import { useMapsLibrary } from './maps-library.svelte.js';

type Suggestion = google.maps.places.AutocompleteSuggestion;

/** The [options of Google](https://developers.google.com/maps/documentation/javascript/reference/autocomplete-data#AutocompleteRequest) for a request. */
export type AutocompleteRequestOptions = Omit<google.maps.places.AutocompleteRequest, 'input' | 'sessionToken'>;

export interface AutocompleteSuggestions {
  /** The suggestions for the text. They stay until the ones for the next text arrive. */
  readonly suggestions: Suggestion[];
  readonly isLoading: boolean;
  /** Why the last request failed. */
  readonly error: unknown;
  /** Loads the fields of the place that the visitor has chosen. This ends the session, and Google charges for the fields. */
  fetchPlace: (suggestion: Suggestion, fields: string[]) => Promise<google.maps.places.Place>;
  /** Removes the suggestions and starts a new session. Only needed when a page ends the search without `fetchPlace`. */
  resetSession: () => void;
}

/**
 * Looks for places while the visitor types into a field of the page. Call it during the initialization of a component inside of `APIProvider`.
 * Both functions are read again when a state in them changes. Without a map on the page, show the logo of Google next to the suggestions.
 */
export function useAutocompleteSuggestions(
  input: () => string,
  options?: () => AutocompleteRequestOptions,
  /** Milliseconds without a change after which the request is sent. */
  { debounce = 200 }: { debounce?: number } = {}
): AutocompleteSuggestions {
  const provider = getProvider('useAutocompleteSuggestions');
  const places = useMapsLibrary('places');

  let suggestions = $state.raw<Suggestion[]>([]);
  let isLoading = $state(false);
  let error = $state.raw<unknown>();

  // Google charges for each request on its own when a session goes on after the choice of a place, and does not say so
  let sessionToken: google.maps.places.AutocompleteSessionToken | undefined;
  /** What the field may contain after a choice: the text from before it, and what the page may write. */
  let chosen: unknown[] = [];

  /** Ends the wait for the current request, or the one before it. */
  let cancel: (() => void) | undefined;

  function clear() {
    cancel?.();
    suggestions = [];
    isLoading = false;
  }

  async function request(library: google.maps.PlacesLibrary, details: AutocompleteRequestOptions & { input: string }) {
    let canceled = false;
    cancel = () => (canceled = true);
    isLoading = true;
    try {
      sessionToken ??= new library.AutocompleteSessionToken();
      const answer = await library.AutocompleteSuggestion.fetchAutocompleteSuggestions({ ...details, sessionToken });
      if (canceled) return;
      suggestions = answer.suggestions;
      error = undefined;
      isLoading = false;
    } catch (reason) {
      if (canceled) return;
      const known = error;
      suggestions = [];
      error = reason;
      isLoading = false;
      // Not for each letter
      if (!known) provider.fail(reason);
    }
  }

  $effect(() => {
    const library = places.current;
    const text = input();
    const details = { ...options?.(), input: text };
    if (!library) return;

    return untrack(() => {
      if (chosen.includes(text)) return clear();
      // The visitor looks for something else
      chosen = [];
      // A request without text throws, and one with only spaces finds nothing
      if (!text.trim()) return clear();
      const timer = setTimeout(() => void request(library, details), debounce);
      cancel = () => clearTimeout(timer);
      return () => cancel?.();
    });
  });

  function resetSession() {
    clear();
    sessionToken = undefined;
    chosen = [];
  }

  return {
    get suggestions() {
      return suggestions;
    },
    get isLoading() {
      return isLoading;
    },
    get error() {
      return error;
    },
    async fetchPlace({ placePrediction }, fields) {
      if (!placePrediction) throw new Error('svelte-third-parties: this suggestion has no place');
      resetSession();
      chosen = [untrack(input), placePrediction.text.text];
      const place = placePrediction.toPlace();
      await place.fetchFields({ fields });
      chosen.push(place.formattedAddress, place.displayName);
      return place;
    },
    resetSession
  };
}
