<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { APIProvider, PlaceAutocomplete } from 'svelte-third-parties/google-maps';

  const near = page.url.searchParams.has('lazy') ? undefined : 'eager';

  let address = $state('');
  let region = $state('jp');
  let shown = $state(true);
  let entries = $state<string[]>([]);
  const add = (entry: string) => entries.push(entry);
  const fail = (error: unknown) => add('error ' + (error as Error).message.replace('svelte-third-parties: ', ''));

  // Pages that change the text of the field, or remove the field, at the moment of the choice
  $effect(() => {
    if (!address.includes(' ')) return;
    if (page.url.searchParams.has('short')) address = address.split(' ')[0];
    if (page.url.searchParams.has('once')) shown = false;
  });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    add('sent ' + new URLSearchParams([...new FormData(event.target as HTMLFormElement)] as string[][]));
  }
</script>

<a href={resolve('/')}>Top</a>
<output>{entries.join(', ')}</output>
<p data-testid="address">{address}</p>
<button onclick={() => (address = 'Kyoto')}>Kyoto</button>
<button onclick={() => (region = 'us')}>United States</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
{#if near === undefined}<div style="height: 3000px"></div>{/if}

<APIProvider apiKey="KEY" onLoad={() => add('load')} onError={fail}>
  <form onsubmit={submit}>
    <label for="address">Address</label>
    {#if shown}
      <PlaceAutocomplete
        id="address"
        name="address"
        class="wide"
        style="max-width: 400px"
        placeholder="Street"
        data-kind="home"
        bind:value={address}
        loading={near}
        includedRegionCodes={[region]}
        noInputIcon
        fields={['formattedAddress']}
        onPlaceSelect={(place) => add('place ' + place.formattedAddress)}
        oninput={() => add('input')}
      />
    {/if}
    <button>Send</button>
    <button type="reset">Reset</button>
  </form>
</APIProvider>

<style>
  :global(.wide) {
    width: 90%;
  }
</style>
