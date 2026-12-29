<script lang="ts">
  import { flushSync, onMount } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { whenNear } from '../load-script.js';
  import { getProvider } from './context.js';

  type Options = google.maps.places.PlaceAutocompleteElementOptions;

  /** The options that only the field of Google knows. */
  const googleOptions = {
    description: 0,
    futureOpeningBusinessesIncluded: 0,
    includedPrimaryTypes: 0,
    includedRegionCodes: 0,
    internalUsageAttributionIds: 0,
    locationBias: 0,
    locationRestriction: 0,
    noClearButton: 0,
    noInputIcon: 0,
    origin: 0,
    pureServiceAreaBusinessesIncluded: 0,
    requestedLanguage: 0,
    requestedRegion: 0,
    unitSystem: 0
  };

  interface Props extends Pick<Options, keyof typeof googleOptions>, Omit<HTMLAttributes<HTMLElement>, 'children'> {
    /** The text of the field, which is also what a form sends. */
    value?: string;
    name?: string;
    placeholder?: string;
    maxlength?: number;
    disabled?: boolean;
    readonly?: boolean;
    /** The [fields](https://developers.google.com/maps/documentation/javascript/place-class-data-fields) to load for the place. Google charges for them. Without them, `onPlaceSelect` gets only its `id`. */
    fields?: string[];
    /** Runs when the visitor has chosen a place and its `fields` have loaded. */
    onPlaceSelect?: (place: google.maps.places.Place) => void;
    /** `lazy`, the default, loads the API when the field comes near the viewport. */
    loading?: 'lazy' | 'eager';
    class?: string;
    style?: string;
  }

  let {
    value = $bindable(),
    fields,
    onPlaceSelect,
    loading = 'lazy',
    class: className = '',
    ...rest
  }: Props = $props();

  const provider = getProvider('PlaceAutocomplete');

  const split = (ofGoogle: boolean) =>
    Object.fromEntries(Object.entries(rest).filter(([name]) => name in googleOptions === ofGoogle));

  /** The plain field, which stays when Google does not load. */
  let input = $state<HTMLInputElement>();
  let field = $state<google.maps.places.PlaceAutocompleteElement>();
  let loaded = $state(false);
  let drawn = $state(false);
  /** Whether the field of Google has taken the place of the plain one. */
  let shown = $state(false);

  onMount(() => {
    let removed = false;
    const load = () =>
      provider.load('places').then(
        () => {
          if (!removed) loaded = true;
        },
        // The provider reports it
        () => {}
      );
    const cancel = loading === 'eager' ? void load() : input && whenNear(input, load);
    return () => {
      removed = true;
      cancel?.();
    };
  });

  // Google draws the field some time after it is on the page. Until then it has no height and takes no focus.
  $effect(() => {
    if (!field || drawn) return;
    const element = field;
    const observer = new ResizeObserver(() => {
      if (!element.clientHeight) return;
      observer.disconnect();
      drawn = true;
      show();
    });
    observer.observe(element);
    return () => observer.disconnect();
  });

  function show() {
    const focused = input?.matches(':focus');
    // Chromium selects the text of a field that gets the focus, so the next letter would replace it
    if (!drawn || shown || (focused && input?.value)) return;
    flushSync(() => (shown = true));
    if (focused) field?.focus();
  }

  // Not in the markup, where Svelte writes the names in lower case
  let lastOptions: Record<string, unknown> = {};
  $effect(() => {
    if (!field) return;
    const options = split(true);
    for (const name of Object.keys({ ...lastOptions, ...options })) {
      if (options[name] !== lastOptions[name]) Object.assign(field, { [name]: options[name] ?? null });
    }
    lastOptions = options;
  });

  /** The place that belongs to the text of the field. */
  let latest: google.maps.places.Place | undefined;

  $effect(() => {
    if (!field || field.value === (value ?? '')) return;
    field.value = value ?? '';
    latest = undefined;
  });

  $effect(() => {
    if (!field) return;
    const element = field;

    async function select({ placePrediction }: google.maps.places.PlacePredictionSelectEvent) {
      // At once, because a page that changes this text still wants the place
      flushSync(() => (value = element.value));
      if (!element.isConnected) return;
      const place = (latest = placePrediction.toPlace());
      try {
        if (fields?.length) await place.fetchFields({ fields });
      } catch (error) {
        provider.fail(error);
        return;
      }
      if (latest === place) onPlaceSelect?.(place);
    }
    function change() {
      value = element.value;
      latest = undefined;
    }
    // The button that empties the field causes no `input` event
    function click() {
      if (value && !element.value) element.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const refuse = () => provider.fail(new Error('svelte-third-parties: Google refused to look for places'));

    element.addEventListener('gmp-select', select);
    element.addEventListener('input', change);
    element.addEventListener('click', click);
    // It comes for each letter
    element.addEventListener('gmp-error', refuse, { once: true });
    return () => {
      latest = undefined;
      element.removeEventListener('gmp-select', select);
      element.removeEventListener('input', change);
      element.removeEventListener('click', click);
      element.removeEventListener('gmp-error', refuse);
    };
  });

  /** The field of Google keeps its text when the form is reset. */
  function reset(event: Event) {
    if (shown && !event.defaultPrevented && (event.target as Element).contains(field ?? null)) value = '';
  }
</script>

<svelte:document onreset={reset} />

{#if !shown}
  <input
    type="text"
    {...split(false)}
    class="place {className}"
    bind:this={input}
    bind:value
    oninputcapture={show}
    onfocusoutcapture={show}
  />
{/if}
{#if loaded}
  <svelte:element
    this={"gmp-place-autocomplete"}
    {...shown ? split(false) : { inert: true }}
    class="place {shown ? className : 'waiting'}"
    bind:this={field}
  />
{/if}

<style>
  /* `:where` lets a class of the page change it */
  :where(.place) {
    /* Google follows the system otherwise, also on a page that is always light */
    color-scheme: inherit;
  }

  /* The size of the field of Google, so that nothing moves */
  :where(input.place) {
    box-sizing: border-box;
    width: 100%;
    height: 50px;
    padding: 0 48px;
    border: 1px solid;
    border-radius: 3px;
    font:
      16px Arial,
      sans-serif;
  }

  .waiting {
    position: absolute !important;
    visibility: hidden !important;
  }
</style>
