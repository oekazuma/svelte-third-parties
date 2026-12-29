<script lang="ts">
  import { useAutocompleteSuggestions, useMapsLibrary } from 'svelte-third-parties/google-maps';

  let text = $state('');
  let region = $state('jp');
  let chosen = $state('');

  const places = useMapsLibrary('places');
  const search = useAutocompleteSuggestions(
    () => text,
    () => ({ includedRegionCodes: [region] })
  );

  const error = $derived((search.error as Error | undefined)?.message ?? '');

  async function choose(suggestion: google.maps.places.AutocompleteSuggestion) {
    try {
      const place = await search.fetchPlace(suggestion, ['formattedAddress']);
      chosen = text = place.formattedAddress ?? '';
    } catch (error) {
      chosen = 'failed ' + (error as Error).message;
    }
  }
</script>

<input aria-label="Search" bind:value={text} />
<button onclick={() => (region = 'us')}>United States</button>
<button onclick={search.resetSession}>New session</button>
<p data-testid="library">{places.current ? 'library' : 'no library'}</p>
<p data-testid="state">{search.isLoading ? 'loading' : 'idle'} {error}</p>
<p data-testid="chosen">{chosen}</p>
<ul>
  {#each search.suggestions as suggestion (suggestion.placePrediction?.placeId)}
    <li><button onclick={() => choose(suggestion)}>{suggestion.placePrediction?.text.text}</button></li>
  {/each}
</ul>
