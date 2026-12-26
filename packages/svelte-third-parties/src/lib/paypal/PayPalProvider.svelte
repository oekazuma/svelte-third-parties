<script lang="ts">
  import { onMount } from 'svelte';
  import { setProvider } from './context.js';
  import { checkAccess, loadPayPal } from './sdk.js';
  import {
    INSTANCE_LOADING_STATE,
    type EligiblePaymentMethodsOutput,
    type PayPalProviderProps,
    type SdkInstance
  } from './types.js';

  let {
    clientId,
    clientToken,
    environment,
    debug,
    dataNamespace,
    nonce,
    components = ['paypal-payments'],
    locale,
    pageType,
    merchantId,
    clientMetadataId,
    partnerAttributionId,
    shopperSessionId,
    testBuyerCountry,
    eligibleMethodsResponse,
    children
  }: PayPalProviderProps = $props();

  let sdkInstance = $state.raw<SdkInstance | null>(null);
  let loadingStatus = $state<INSTANCE_LOADING_STATE>(INSTANCE_LOADING_STATE.PENDING);
  let error = $state.raw<Error | null>(null);
  let accessError = $state.raw<Error | null>(null);
  let isHydrated = $state(false);
  let attempt = $state(0);
  let answer = $state.raw<{ sdkInstance: SdkInstance; methods: EligiblePaymentMethodsOutput }>();

  // As text, because all props count as changed when the page spreads a new object with the same values
  const script = $derived(JSON.stringify({ environment, debug, dataNamespace, nonce }));
  const options = $derived(
    JSON.stringify({
      components,
      locale,
      pageType,
      merchantId,
      clientMetadataId,
      partnerAttributionId,
      shopperSessionId,
      testBuyerCountry
    })
  );
  const kind = $derived(clientToken ? 'clientToken' : 'clientId');
  const credential = $derived(clientToken || clientId);

  /** The answer of the server, for a page that does not ask. */
  const hydrated = $derived.by(() => {
    if (!sdkInstance || !eligibleMethodsResponse || accessError) return null;
    try {
      return sdkInstance.hydrateEligibleMethods(eligibleMethodsResponse);
    } catch (reason) {
      console.error(reason);
      return null;
    }
  });

  onMount(() => {
    isHydrated = true;
  });

  $effect(() => {
    const name = kind;
    const promise = Promise.resolve(credential);
    // Nobody waits for it until PayPal loads. `error` has the reason after that.
    promise.catch(() => {});
    if (!attempt) return;
    const settings = JSON.parse(options);
    const loading = loadPayPal(JSON.parse(script));
    const value = promise.catch((reason) => {
      throw new Error(`svelte-third-parties: the promise for the ${name} of PayPal has failed`, { cause: reason });
    });
    let current = true;
    loadingStatus = INSTANCE_LOADING_STATE.PENDING;
    error = null;

    void (async () => {
      try {
        const [paypal, id] = await Promise.all([loading, value]);
        // The page can pass it later
        if (!id || !current) return;
        const access = name === 'clientId' ? checkAccess(id) : null;
        const instance = await paypal.createInstance({ ...settings, [name]: id });
        if (!current) return;
        sdkInstance = instance;
        accessError = access;
        loadingStatus = INSTANCE_LOADING_STATE.RESOLVED;
      } catch (reason) {
        if (!current) return;
        error = reason instanceof Error ? reason : new Error(String(reason));
        loadingStatus = INSTANCE_LOADING_STATE.REJECTED;
      }
    })();

    return () => {
      current = false;
    };
  });

  setProvider({
    get sdkInstance() {
      return sdkInstance;
    },
    get loadingStatus() {
      return loadingStatus;
    },
    get error() {
      return error;
    },
    get isHydrated() {
      return isHydrated;
    },
    get eligiblePaymentMethods() {
      return answer && answer.sdkInstance === sdkInstance ? answer.methods : hydrated;
    },
    get eligibleMethodsResponse() {
      return eligibleMethodsResponse;
    },
    get accessError() {
      return accessError;
    },
    load(failure = error) {
      if (!attempt || (error && error === failure)) attempt++;
    },
    share(sdkInstance, methods) {
      answer = { sdkInstance, methods };
    }
  });
</script>

{@render children?.()}
