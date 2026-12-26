import { onMount, untrack } from 'svelte';
import { waitFor, whenNear } from '../load-script.js';
import { getProvider } from './context.js';
import {
  INSTANCE_LOADING_STATE,
  type BasePaymentSessionReturn,
  type OnCompleteData,
  type OnErrorData,
  type PayPalGuestPaymentSessionReturn,
  type PayPalPresentationModeOptions,
  type UsePayLaterOneTimePaymentSessionProps,
  type UsePayPalCreditOneTimePaymentSessionProps,
  type UsePayPalCreditSavePaymentSessionProps,
  type UsePayPalGuestPaymentSessionProps,
  type UsePayPalOneTimePaymentSessionProps,
  type UsePayPalSavePaymentSessionProps,
  type UsePayPalSubscriptionPaymentSessionProps,
  type UseVenmoOneTimePaymentSessionProps,
  type UseVenmoSavePaymentSessionProps
} from './types.js';

/** The functions of PayPal that begin a payment, and the part of the SDK that has them. */
const PARTS = {
  createPayPalOneTimePaymentSession: 'paypal-payments',
  createPayPalSavePaymentSession: 'paypal-payments',
  createPayLaterOneTimePaymentSession: 'paypal-payments',
  createPayPalCreditOneTimePaymentSession: 'paypal-payments',
  createPayPalCreditSavePaymentSession: 'paypal-payments',
  createPayPalGuestOneTimePaymentSession: 'paypal-guest-payments',
  createPayPalSubscriptionPaymentSession: 'paypal-subscriptions',
  createVenmoOneTimePaymentSession: 'venmo-payments',
  createVenmoSavePaymentSession: 'venmo-payments'
};
export type Method = keyof typeof PARTS;

interface Callbacks {
  onApprove?: (data: never) => Promise<void>;
  onCancel?: (data: never) => void;
  onError?: (error: OnErrorData) => void;
  onComplete?: (data: OnCompleteData) => void;
}

/** What the props of all ways to pay have in common. */
export interface SessionOptions extends PayPalPresentationModeOptions, Callbacks {
  createOrder?: () => Promise<object>;
  createVaultToken?: () => Promise<object>;
  createSubscription?: () => Promise<object>;
  orderId?: string;
  sandboxSupport?: object;
}

interface Session {
  start(mode: object, order?: Promise<object>): Promise<void | { redirectURL?: string }>;
  cancel(): void;
  destroy(): void;
  hasReturned?(): boolean;
  resume?(): Promise<void>;
}

/** The address of the return from PayPal that has been dealt with. It stays there when the component appears again. */
let resumed: string | undefined;

function report(reason: unknown, onError: SessionOptions['onError']) {
  if (onError) onError(reason instanceof Error ? reason : new Error(String(reason)));
  else console.error(reason);
}

/**
 * With an `element`, PayPal loads when that comes near the viewport. `card` is the button of PayPal for cards, below
 * which its form opens.
 */
export function createSession(
  name: string,
  method: Method,
  read: () => SessionOptions,
  element?: () => HTMLElement,
  card?: () => (HTMLElement & { disabled?: boolean }) | null
): BasePaymentSessionReturn {
  const provider = getProvider(name);
  /** The payment that is going on. */
  let open: Session | undefined;
  let removed = false;

  const isPending = $derived(provider.loadingStatus === INSTANCE_LOADING_STATE.PENDING);
  const error = $derived.by(() => {
    if (provider.error || !provider.sdkInstance) return provider.error;
    if (typeof provider.sdkInstance[method] === 'function') return null;
    return new Error(`svelte-third-parties: add "${PARTS[method]}" to the components of PayPalProvider`);
  });
  const returns = $derived(['redirect', 'direct-app-switch'].includes(read().presentationMode ?? 'auto'));

  /** The options of this moment, because they can change while PayPal is open. */
  function current() {
    const {
      presentationMode = 'auto',
      fullPageOverlay,
      autoRedirect,
      sandboxSupport,
      createOrder,
      createVaultToken,
      createSubscription,
      ...options
    } = read();
    return {
      mode: { presentationMode, fullPageOverlay, autoRedirect, sandboxSupport, targetElement: card?.() ?? undefined },
      createOrder: createOrder ?? createVaultToken ?? createSubscription,
      options
    };
  }

  // One for each payment. With a single one, which has to be made anew for other options, PayPal would close in the
  // middle of a payment when the page changes.
  function create(options: Callbacks & { orderId?: string }): Session {
    // Before the page hears of it, so that its answer, such as another page, does not end the payment a second time
    const ending = <Data, Result>(handler: ((data: Data) => Result) | undefined) =>
      handler &&
      ((data: Data) => {
        if (open === session) open = undefined;
        return handler(data);
      });
    const onCancel = ending(options.onCancel as ((data: { orderId?: string }) => void) | undefined);
    const onComplete = ending(options.onComplete ?? (() => {}))!;
    const created: Session = provider.sdkInstance![method]({
      ...options,
      onApprove: ending(options.onApprove),
      onCancel,
      onComplete
    });
    const session = card ? withoutTraces(created) : created;
    return session;

    /** PayPal closes the form of the card button without a call, and leaves the button disabled. */
    function withoutTraces(form: Session): Session {
      let { orderId } = options;
      const destroy = () => {
        form.destroy();
        const button = card!();
        if (button) button.disabled = false;
      };
      return {
        start(mode, order: Promise<{ orderId?: string }> | undefined) {
          order?.then(
            (value) => (orderId = value?.orderId),
            () => {}
          );
          return form.start(mode, order);
        },
        destroy,
        cancel() {
          destroy();
          onCancel?.({ orderId });
          onComplete({ paymentSessionState: 'canceled' });
        }
      };
    }
  }

  async function run<Result>(
    options: Callbacks,
    action: (session: Session) => Result
  ): Promise<Awaited<Result> | undefined> {
    let session: Session | undefined;
    try {
      open = session = create(options);
      return await action(session);
    } catch (reason) {
      // The visitor or the page may have ended the payment before the order fails
      if (open !== session) {
        report(reason, undefined);
        return;
      }
      open = undefined;
      // PayPal calls neither of them here
      report(reason, options.onError);
      options.onComplete?.({ paymentSessionState: 'error' });
    }
  }

  async function handleClick() {
    if (removed) return;
    const { mode, createOrder, options } = current();
    if (error || isPending) {
      return report(error ?? new Error('svelte-third-parties: PayPal has not loaded yet'), options.onError);
    }
    open?.cancel();
    open = undefined;
    // Without a wait before it, because browsers open a window only in the step of the click
    return run(options, (session) => {
      const order = createOrder?.();
      const payment = session.start(mode, order);
      // PayPal can take a while until it looks at the order. `payment` has its failure as well.
      void Promise.resolve(order).catch(() => {});
      return payment;
    });
  }

  function handleDestroy() {
    open?.destroy();
    open = undefined;
  }

  onMount(() => {
    const failure = provider.error;
    const stop =
      element && !returns ? whenNear(element(), () => provider.load()) : waitFor('idle', () => provider.load(failure));
    return () => {
      removed = true;
      stop();
      handleDestroy();
    };
  });

  $effect(() => {
    if (!returns || error || isPending) return;
    untrack(() => {
      // The mode can change during a payment, which has to stay the open one
      if (open || resumed === location.href) return;
      void run(current().options, (session) => {
        // PayPal does not look at it, so a session for payments would take the return of a saved account as well
        const saved = /[?#&](vaultSetupToken|approval_token_id|approval_session_id)=/.test(location.href);
        if (!session.hasReturned?.() || saved !== method.includes('Save')) return handleDestroy();
        resumed = location.href;
        return session.resume?.();
      });
    });
  });

  return {
    get error() {
      return error;
    },
    get isPending() {
      return isPending;
    },
    handleClick,
    handleCancel: () => open?.cancel(),
    handleDestroy
  };
}

const reader =
  <Props>(props: Props | (() => Props)) =>
  () =>
    typeof props === 'function' ? (props as () => Props)() : props;

/**
 * For a button of your own. Call it during the initialization of a component inside of `PayPalProvider`, with a function
 * when the options change. The payment keeps the options that it has at the click.
 */
export function usePayPalOneTimePaymentSession(
  props: UsePayPalOneTimePaymentSessionProps | (() => UsePayPalOneTimePaymentSessionProps)
): BasePaymentSessionReturn {
  return createSession('usePayPalOneTimePaymentSession', 'createPayPalOneTimePaymentSession', reader(props));
}

/** For a Pay Later button of your own. See `usePayPalOneTimePaymentSession`. */
export function usePayLaterOneTimePaymentSession(
  props: UsePayLaterOneTimePaymentSessionProps | (() => UsePayLaterOneTimePaymentSessionProps)
): BasePaymentSessionReturn {
  return createSession('usePayLaterOneTimePaymentSession', 'createPayLaterOneTimePaymentSession', reader(props));
}

/** For a PayPal Credit button of your own. See `usePayPalOneTimePaymentSession`. */
export function usePayPalCreditOneTimePaymentSession(
  props: UsePayPalCreditOneTimePaymentSessionProps | (() => UsePayPalCreditOneTimePaymentSessionProps)
): BasePaymentSessionReturn {
  return createSession(
    'usePayPalCreditOneTimePaymentSession',
    'createPayPalCreditOneTimePaymentSession',
    reader(props)
  );
}

/** Saves PayPal Credit without a payment. See `usePayPalOneTimePaymentSession`. */
export function usePayPalCreditSavePaymentSession(
  props: UsePayPalCreditSavePaymentSessionProps | (() => UsePayPalCreditSavePaymentSessionProps)
): BasePaymentSessionReturn {
  return createSession('usePayPalCreditSavePaymentSession', 'createPayPalCreditSavePaymentSession', reader(props));
}

/** Saves the PayPal account of the visitor without a payment. See `usePayPalOneTimePaymentSession`. */
export function usePayPalSavePaymentSession(
  props: UsePayPalSavePaymentSessionProps | (() => UsePayPalSavePaymentSessionProps)
): BasePaymentSessionReturn {
  return createSession('usePayPalSavePaymentSession', 'createPayPalSavePaymentSession', reader(props));
}

/** Begins a subscription. See `usePayPalOneTimePaymentSession`. */
export function usePayPalSubscriptionPaymentSession(
  props: UsePayPalSubscriptionPaymentSessionProps | (() => UsePayPalSubscriptionPaymentSessionProps)
): BasePaymentSessionReturn {
  return createSession('usePayPalSubscriptionPaymentSession', 'createPayPalSubscriptionPaymentSession', reader(props));
}

/** For a Venmo button of your own. See `usePayPalOneTimePaymentSession`. */
export function useVenmoOneTimePaymentSession(
  props: UseVenmoOneTimePaymentSessionProps | (() => UseVenmoOneTimePaymentSessionProps)
): BasePaymentSessionReturn {
  return createSession('useVenmoOneTimePaymentSession', 'createVenmoOneTimePaymentSession', reader(props));
}

/** Saves the Venmo account of the visitor without a payment. See `usePayPalOneTimePaymentSession`. */
export function useVenmoSavePaymentSession(
  props: UseVenmoSavePaymentSessionProps | (() => UseVenmoSavePaymentSessionProps)
): BasePaymentSessionReturn {
  return createSession('useVenmoSavePaymentSession', 'createVenmoSavePaymentSession', reader(props));
}

/**
 * Takes the card of a visitor without an account. `buttonRef.current` has to be a `<paypal-basic-card-button>` in a
 * `<paypal-basic-card-container>`, where the form opens. See `usePayPalOneTimePaymentSession`.
 */
export function usePayPalGuestPaymentSession(
  props: UsePayPalGuestPaymentSessionProps | (() => UsePayPalGuestPaymentSessionProps)
): PayPalGuestPaymentSessionReturn {
  const buttonRef: PayPalGuestPaymentSessionReturn['buttonRef'] = { current: null };
  const session = createSession(
    'usePayPalGuestPaymentSession',
    'createPayPalGuestOneTimePaymentSession',
    reader(props),
    undefined,
    () => buttonRef.current
  );
  return Object.defineProperty(session, 'buttonRef', { value: buttonRef }) as PayPalGuestPaymentSessionReturn;
}
