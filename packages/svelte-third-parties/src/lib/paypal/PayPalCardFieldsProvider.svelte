<script lang="ts">
  import { untrack } from 'svelte';
  import { setCardFields, toError, type CardFieldsSessionType } from './card-fields.svelte.js';
  import { getProvider } from './context.js';
  import {
    INSTANCE_LOADING_STATE,
    type CardFieldsSession,
    type CardFieldType,
    type PayPalCardFieldsProviderProps,
    type SdkInstance,
    type SubmitOptions
  } from './types.js';

  let { amount, isCobrandedEligible, children, ...handlers }: PayPalCardFieldsProviderProps = $props();

  const EVENTS = [
    'blur',
    'cardtypechange',
    'change',
    'empty',
    'focus',
    'inputsubmit',
    'notempty',
    'validitychange'
  ] as const;

  interface Form {
    session: CardFieldsSession;
    /** One element for each type. PayPal makes no second one, and to destroy one removes all of them. */
    fields: Map<CardFieldType, { element: HTMLElement; options: string }>;
    settings: string;
  }

  const provider = getProvider('PayPalCardFieldsProvider');

  let type = $state<CardFieldsSessionType>();
  let sdkInstance = $state.raw<SdkInstance | null>(null);
  let form = $state.raw<Form | null>(null);
  /** The form that has a number. PayPal throws when another field appears without one. */
  let ready = $state.raw<Form>();
  /** A new value makes a new form. */
  let version = $state.raw({});
  /** Why PayPal can make no form at all. */
  let missing = $state.raw<Error | null>(null);
  let failure = $state.raw<Error | null>(null);
  let paying = $state(false);
  let payment: Promise<unknown> | undefined;
  let abandon: (() => void) | undefined;

  const error = $derived(missing ?? failure);
  const settings = $derived(JSON.stringify({ amount, isCobrandedEligible }));

  $effect(() => {
    if (error) console.error(error);
  });

  function findMissing(sdk: SdkInstance | null) {
    if (!sdk || typeof sdk.createCardFieldsOneTimePaymentSession === 'function') return null;
    return new Error('svelte-third-parties: add "card-fields" to the components of PayPalProvider');
  }

  // A payment keeps its form while the settings of the page change
  $effect(() => {
    if (paying) return;
    sdkInstance = provider.sdkInstance;
    missing = provider.error ?? provider.accessError ?? findMissing(provider.sdkInstance);
  });

  $effect(() => {
    void version;
    failure = null;
    if (!sdkInstance || !type || missing) return;
    let session: CardFieldsSession;
    try {
      session =
        type === 'save-payment'
          ? sdkInstance.createCardFieldsSavePaymentSession()
          : sdkInstance.createCardFieldsOneTimePaymentSession();
    } catch (reason) {
      failure = toError(reason);
      return;
    }
    for (const event of EVENTS) void session.on(event, (payload) => handlers[event]?.(payload));
    form = { session, fields: new Map(), settings: '{}' };
    return () => {
      abandon?.();
      session.destroy();
      form = null;
    };
  });

  $effect(() => {
    if (!form || paying || form.settings === settings) return;
    form.settings = settings;
    try {
      form.session.update(JSON.parse(settings));
      failure = null;
    } catch (reason) {
      failure = toError(reason);
    }
  });

  async function pay({ session }: Form, id: string | Promise<string>, options?: SubmitOptions) {
    paying = true;
    // PayPal gives no answer when the fields go away
    const left = new Promise<never>((_, reject) => {
      abandon = () => reject(new Error('svelte-third-parties: the card fields have left the page during the payment'));
    });
    try {
      const value = await Promise.race([id, left]);
      return await Promise.race([session.submit(value, options), left]);
    } finally {
      paying = false;
      payment = abandon = undefined;
    }
  }

  setCardFields({
    get error() {
      return error;
    },
    use(value) {
      type = value;
    },
    load: () => provider.load(),
    show(type, options, box) {
      if (!form || (type !== 'number' && ready !== form)) return;
      let field = form.fields.get(type);
      if (!field) {
        field = { element: form.session.createCardFieldsComponent({ type, ...JSON.parse(options) }), options };
        form.fields.set(type, field);
      }
      const { element } = field;
      // The field of the number sends the card, and starts anew when it moves
      const move = () => {
        if (type === 'number') abandon?.();
      };
      move();
      box.append(element);
      if (type === 'number') ready = form;
      return () => {
        // Another component may have it already
        if (element.parentNode !== box) return;
        move();
        element.remove();
      };
    },
    compare(type, options) {
      if (paying) return;
      // Two fields of one type would otherwise draw each other anew without an end
      const field = untrack(() => form)?.fields.get(type);
      if (field && field.options !== options) version = {};
    },
    async submit(use, id, options) {
      // The page can create an order for each click. Only that of the first one counts.
      void Promise.resolve(id).catch(() => {});
      const early = new Error('svelte-third-parties: PayPal has not loaded yet');
      // With a form, the error is only about its settings. The order has the amount that counts.
      if (!form) throw error ?? early;
      if (!payment && provider.loadingStatus === INSTANCE_LOADING_STATE.PENDING) throw early;
      if (use !== type) {
        throw new Error('svelte-third-parties: a PayPalCardFieldsProvider can take a payment or save a card, not both');
      }
      if (!form.fields.get('number')?.element.isConnected) {
        throw new Error('svelte-third-parties: PayPalCardFieldsProvider needs a PayPalCardNumberField in the page');
      }
      return (payment ??= pay(form, id, options));
    }
  });
</script>

{@render children?.()}
