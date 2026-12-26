import { onMount, untrack } from 'svelte';
import { waitFor, whenNear } from '../load-script.js';
import { getProvider } from './context.js';
import {
  INSTANCE_LOADING_STATE,
  type BasePaymentSessionReturn,
  type OneTimePaymentSession,
  type PayPalOneTimePaymentSessionOptions,
  type UsePayPalOneTimePaymentSessionProps
} from './types.js';

/** The address of the return from PayPal that has been dealt with. It stays there when the component appears again. */
let resumed: string | undefined;

function report(reason: unknown, onError: UsePayPalOneTimePaymentSessionProps['onError']) {
  if (onError) onError(reason instanceof Error ? reason : new Error(String(reason)));
  else console.error(reason);
}

/** With an `element`, PayPal loads when that comes near the viewport. */
export function createSession(
  name: string,
  read: () => UsePayPalOneTimePaymentSessionProps,
  element?: () => HTMLElement
): BasePaymentSessionReturn {
  const provider = getProvider(name);
  /** The payment that is going on. */
  let open: OneTimePaymentSession | undefined;
  let removed = false;

  const isPending = $derived(provider.loadingStatus === INSTANCE_LOADING_STATE.PENDING);
  const error = $derived.by(() => {
    if (provider.error || !provider.sdkInstance) return provider.error;
    if (typeof provider.sdkInstance.createPayPalOneTimePaymentSession === 'function') return null;
    return new Error('svelte-third-parties: add "paypal-payments" to the components of PayPalProvider');
  });
  const returns = $derived(['redirect', 'direct-app-switch'].includes(read().presentationMode ?? 'auto'));

  /** The options of this moment, because they can change while PayPal is open. */
  function current() {
    const { presentationMode = 'auto', fullPageOverlay, autoRedirect, createOrder, ...options } = read();
    return { mode: { presentationMode, fullPageOverlay, autoRedirect }, createOrder, options };
  }

  // One for each payment. With a single one, which has to be made anew for other options, PayPal would close in the
  // middle of a payment when the page changes.
  function create(options: PayPalOneTimePaymentSessionOptions): OneTimePaymentSession {
    // Before the page hears of it, so that its answer, such as another page, does not end the payment a second time
    const ending = <Data, Result>(handler: ((data: Data) => Result) | undefined) =>
      handler &&
      ((data: Data) => {
        if (open === session) open = undefined;
        return handler(data);
      });
    const session = provider.sdkInstance!.createPayPalOneTimePaymentSession({
      ...options,
      onApprove: ending(options.onApprove),
      onCancel: ending(options.onCancel),
      onComplete: ending(options.onComplete ?? (() => {}))
    });
    return session;
  }

  async function run<Result>(
    options: PayPalOneTimePaymentSessionOptions,
    action: (session: OneTimePaymentSession) => Result
  ): Promise<Awaited<Result> | undefined> {
    let session: OneTimePaymentSession | undefined;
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
        if (!session.hasReturned?.()) return handleDestroy();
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

/**
 * For a button of your own. Call it during the initialization of a component inside of `PayPalProvider`, with a function
 * when the options change. The payment keeps the options that it has at the click.
 */
export function usePayPalOneTimePaymentSession(
  props: UsePayPalOneTimePaymentSessionProps | (() => UsePayPalOneTimePaymentSessionProps)
): BasePaymentSessionReturn {
  return createSession('usePayPalOneTimePaymentSession', () => (typeof props === 'function' ? props() : props));
}
