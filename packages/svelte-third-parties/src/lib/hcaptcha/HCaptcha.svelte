<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { waitFor, whenNear, type LoadTrigger } from '../load-script.js';
  import {
    loadHCaptcha,
    type ExecuteOptions,
    type ExecuteResponse,
    type HCaptchaApi,
    type HCaptchaOptions
  } from './api.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, HCaptchaOptions {
    /** The site key, which is public. */
    sitekey: string;
    /** `invisible` shows no checkbox. Call `execute` to start it. */
    size?: 'normal' | 'compact' | 'invisible';
    theme?: 'light' | 'dark' | 'contrast';
    tabindex?: number;
    /** [Language code](https://docs.hcaptcha.com/languages). The language of the browser by default. */
    languageOverride?: string;
    /** Element, or its `id`, that shows the challenge in place of the popup. */
    'challenge-container'?: string | HTMLElement;
    /** Delays the script of the `invisible` size. The checkbox always loads near the viewport. */
    trigger?: LoadTrigger;
    /** Runs with the token and the ID of the challenge. */
    onVerify?: (token: string, ekey: string) => void;
    /** Runs when the token has expired, and when a changed prop draws the widget again after there was one. */
    onExpire?: () => void;
    /**
     * Runs with a [code of hCaptcha](https://docs.hcaptcha.com/configuration#error-codes), with `script-error` when
     * the script fails to load, and with `invalid-configuration` when hCaptcha does not accept a prop.
     */
    onError?: (error: string) => void;
    /** Runs once, when hCaptcha has loaded and the widget is there. */
    onLoad?: () => void;
    /** Runs each time the widget has been drawn. */
    onReady?: () => void;
    /** Runs when the challenge opens. */
    onOpen?: () => void;
    /** Runs when the visitor closes the challenge. */
    onClose?: () => void;
    /** Runs when the visitor did not answer the challenge in time. */
    onChalExpired?: () => void;
    class?: string;
  }

  let {
    sitekey,
    size = 'normal',
    theme,
    tabindex,
    languageOverride,
    'challenge-container': challengeContainer,
    reCaptchaCompat,
    nonce,
    trigger,
    onVerify,
    onExpire,
    onError,
    onLoad,
    onReady,
    onOpen,
    onClose,
    onChalExpired,
    class: className = '',
    ...rest
  }: Props = $props();

  let element: HTMLElement;
  let api = $state.raw<HCaptchaApi>();
  let widget: string | undefined;
  let loading = false;
  let loaded = false;
  let removed = false;
  let refused = false;
  /** Whether the widget that was drawn before had a token. */
  let hadToken = false;
  let data: object | undefined;
  /** The call that waits for the widget. */
  let queued: (() => void) | undefined;
  /** The latest call, which has no answer yet. hCaptcha leaves its promise open when it drops a call. */
  let latest: { resolve: (answer: ExecuteResponse) => void; reject: (reason: unknown) => void } | undefined;

  // As text, because all props count as changed when the page spreads a new object with the same values
  const parameters = $derived(JSON.stringify({ sitekey, size, theme, tabindex, hl: languageOverride }));
  const container = $derived(challengeContainer);

  function end(reason: unknown, call: typeof latest) {
    queued = undefined;
    call?.reject(reason);
    if (call === latest) latest = undefined;
  }

  const cancel = (reason: string) => end(new Error(reason), latest);

  // The call ends before the page hears of it, because the page may start the next one in its handler
  function fail(code: string) {
    cancel(code);
    onError?.(code);
  }

  async function load() {
    // An effect of the page that starts a check must not run again when the script has loaded
    if (loading || untrack(() => api)) return;
    loading = true;
    try {
      const result = await loadHCaptcha({ reCaptchaCompat, nonce }).finally(() => (loading = false));
      if (!removed) api = result;
    } catch (error) {
      if (!removed) fail((error as Error).message);
    }
  }

  onMount(() => {
    const stop = size !== 'invisible' ? whenNear(element, load) : trigger ? waitFor(trigger, load) : void load();
    return () => {
      removed = true;
      stop?.();
      cancel('hcaptcha-removed');
    };
  });

  $effect(() => {
    if (!api) return;
    const hcaptcha = api;
    const options = { ...JSON.parse(parameters), ...(container && { 'challenge-container': container }) };

    return untrack(() => {
      if (hadToken) {
        hadToken = false;
        onExpire?.();
      }

      // After a callback hCaptcha settles the latest promise. When the page starts a call in its handler, that one
      // would get the old answer, so the handlers wait until hCaptcha is done, and the former call ends before them.
      // They get the call that hCaptcha answers, because the page may have closed that one and started another since.
      // hCaptcha also throws when it is asked about a widget that is gone.
      const live = (run: (code: string, call: typeof latest) => void) => (code: string) => {
        const call = latest;
        queueMicrotask(() => {
          if (widget === id) run(code, call);
        });
      };
      const id = hcaptcha.render(element, {
        ...options,
        callback: live((token, call) => {
          const key = hcaptcha.getRespKey(id!);
          call?.resolve({ response: token, key });
          if (call === latest) latest = undefined;
          onVerify?.(token, key);
        }),
        'expired-callback': live(() => {
          // A reset would drop a call that is already on its way to the next token
          if (!latest) hcaptcha.reset(id!);
          onExpire?.();
        }),
        'error-callback': live((code, call) => {
          // The page has already replaced the call that failed
          if (call !== latest) return;
          hcaptcha.reset(id!);
          end(code, call);
          onError?.(code);
        }),
        'open-callback': live(() => onOpen?.()),
        'close-callback': live((_, call) => {
          end('challenge-closed', call);
          onClose?.();
        }),
        'chalexpired-callback': live((_, call) => {
          end('challenge-expired', call);
          onChalExpired?.();
        })
      });
      refused = id === undefined;
      if (id === undefined) return fail('invalid-configuration');

      widget = id;
      if (data) hcaptcha.setData(id, data);
      if (!loaded) onLoad?.();
      loaded = true;
      onReady?.();
      const call = queued;
      queued = undefined;
      call?.();

      return () => {
        hadToken = hcaptcha.getResponse(id) !== '';
        widget = undefined;
        cancel('hcaptcha-removed');
        hcaptcha.remove(id);
      };
    });
  });

  /**
   * Starts the check, and loads the script first when it has not loaded yet. With `async: true` it returns a promise
   * with the token. The promise rejects with a [code of hCaptcha](https://docs.hcaptcha.com/configuration#error-codes),
   * for example `challenge-closed`, and with an `Error` when the script fails to load or the call has been dropped.
   */
  export function execute<Options extends ExecuteOptions>(
    options?: Options
  ): Options extends { async: true } ? Promise<ExecuteResponse> : void;
  export function execute(options?: ExecuteOptions): Promise<ExecuteResponse> | void {
    cancel('hcaptcha-execute-replaced');
    if (!options?.async) {
      latest = { resolve() {}, reject() {} };
      return start(() => api!.execute(widget!, options));
    }
    return new Promise((resolve, reject) => {
      latest = { resolve, reject };
      start(() => api!.execute(widget!, options)!.then(resolve, reject));
    });
  }

  function start(call: () => void) {
    if (widget !== undefined) call();
    else if (removed) cancel('hcaptcha-removed');
    else if (refused) fail('invalid-configuration');
    else {
      queued = call;
      load();
    }
  }

  /** Clears the token, which the server can check only once. */
  export function resetCaptcha(): void {
    if (widget !== undefined) api!.reset(widget);
    cancel('hcaptcha-reset');
  }

  /** The token, and an empty string without one. */
  export function getResponse(): string {
    return widget === undefined ? '' : api!.getResponse(widget);
  }

  /** The ID of the latest challenge. */
  export function getRespKey(): string {
    return widget === undefined ? '' : api!.getRespKey(widget);
  }

  /** Data for hCaptcha Enterprise, such as `rqdata`. */
  export function setData(value: object): void {
    data = value;
    if (widget !== undefined) api!.setData(widget, value);
  }

  /** Whether the widget is there. */
  export function isReady(): boolean {
    return widget !== undefined;
  }

  /** Closes the challenge. */
  export function close(): void {
    cancel('hcaptcha-closed');
    if (widget !== undefined) api!.close(widget);
  }
</script>

<div
  bind:this={element}
  {...rest}
  class={className}
  class:hcaptcha-checkbox={size !== 'invisible'}
  class:compact={size === 'compact'}
></div>

<style>
  /* The size of the widget, so that the page does not move when it appears */
  .hcaptcha-checkbox {
    min-width: 302px;
    height: 76px;
  }

  .compact {
    min-width: 158px;
    height: 138px;
  }
</style>
