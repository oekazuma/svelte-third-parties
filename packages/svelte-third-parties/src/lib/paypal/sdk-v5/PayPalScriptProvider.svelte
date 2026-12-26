<script lang="ts">
  import { untrack } from 'svelte';
  import { setProvider } from './context.js';
  import { loadSdk, toScript } from './sdk.js';
  import {
    DISPATCH_ACTION,
    SCRIPT_LOADING_STATE,
    type PayPalNamespace,
    type PayPalScriptOptions,
    type PayPalScriptProviderProps
  } from './types.js';

  let { options, deferLoading = false, children }: PayPalScriptProviderProps = $props();

  let reset = $state.raw<{ options: PayPalScriptOptions; given?: string }>();
  let wanted = $state(false);
  let attempt = $state(0);
  let sdk = $state.raw<PayPalNamespace | null>(null);
  let error = $state.raw<Error | null>(null);

  // As text, because a new object with the same values must not close an open payment
  const given = $derived(toScript(options));
  const current = $derived(reset?.options ?? options);
  const script = $derived(toScript(current));
  const loadingStatus = $derived.by(() => {
    if (error) return SCRIPT_LOADING_STATE.REJECTED;
    if (sdk) return SCRIPT_LOADING_STATE.RESOLVED;
    return deferLoading && !attempt ? SCRIPT_LOADING_STATE.INITIAL : SCRIPT_LOADING_STATE.PENDING;
  });

  function load(failure: Error | null) {
    if (!attempt || (error && error === failure)) attempt++;
  }

  // The last change counts, that of the prop or that of `resetOptions`, also when both come in one step
  $effect.pre(() => {
    if (reset && reset.given !== given) reset = undefined;
  });

  $effect(() => {
    if (wanted && !deferLoading) untrack(() => load(null));
  });

  $effect(() => {
    sdk = null;
    error = null;
    if (!attempt || !script) return;
    let live = true;
    loadSdk(script).then(
      (value) => {
        if (live) sdk = value;
      },
      (reason) => {
        if (live) error = reason;
      }
    );
    return () => {
      live = false;
    };
  });

  setProvider({
    get options() {
      return current;
    },
    get sdk() {
      return sdk;
    },
    get error() {
      return error;
    },
    get loadingStatus() {
      return loadingStatus;
    },
    get loadingStatusErrorMessage() {
      return error?.message;
    },
    get isInitial() {
      return loadingStatus === SCRIPT_LOADING_STATE.INITIAL;
    },
    get isPending() {
      return loadingStatus === SCRIPT_LOADING_STATE.PENDING;
    },
    get isResolved() {
      return loadingStatus === SCRIPT_LOADING_STATE.RESOLVED;
    },
    get isRejected() {
      return loadingStatus === SCRIPT_LOADING_STATE.REJECTED;
    },
    request(failure) {
      wanted = true;
      if (!deferLoading) load(failure);
    },
    dispatch(action) {
      if (action.type === DISPATCH_ACTION.RESET_OPTIONS) reset = { options: action.value, given };
      load(error);
    }
  });
</script>

{@render children?.()}
