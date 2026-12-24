<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { waitFor, whenNear, type LoadTrigger } from '../load-script.js';
  import { loadTurnstile, type TurnstileApi } from './api.js';
  import { toParameters, type TurnstileOptions } from './options.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The site key, which is public. */
    siteKey: string;
    options?: TurnstileOptions;
    /** Delays the script of a widget that is not visible from the start. A visible one loads near the viewport. */
    trigger?: LoadTrigger;
    /** CSP nonce for the script element. */
    nonce?: string;
    /** Runs with the token. */
    onSuccess?: (token: string, preClearanceObtained: boolean) => void;
    /** Runs when the token has expired, and when a changed option draws the widget again after there was one. */
    onExpire?: () => void;
    /**
     * Runs with a [code of Cloudflare](https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/),
     * with `script-error` when the script fails to load, and with a message when Cloudflare does not accept an option.
     * Return `true` to keep the code out of the console.
     */
    onError?: (error: string) => void;
    /** Runs when the visitor did not answer the challenge in time. */
    onTimeout?: () => void;
    /** Runs before the visitor has to do something. */
    onBeforeInteractive?: () => void;
    onAfterInteractive?: () => void;
    /** Runs when Turnstile does not support the browser. */
    onUnsupported?: () => void;
    /** Runs with the ID of the widget each time it has been drawn. */
    onWidgetLoad?: (id: string) => void;
    class?: string;
  }

  interface Call {
    resolve: (token: string) => void;
    reject: (error: Error) => void;
  }

  let {
    siteKey,
    options = {},
    trigger,
    nonce,
    onSuccess,
    onExpire,
    onError,
    onTimeout,
    onBeforeInteractive,
    onAfterInteractive,
    onUnsupported,
    onWidgetLoad,
    class: className = '',
    ...rest
  }: Props = $props();

  let element: HTMLElement;
  let api = $state.raw<TurnstileApi>();
  /** With its own `turnstile`, so that an effect of the page that calls a function here does not depend on `api`. */
  let widget: { id: string; turnstile: TurnstileApi } | undefined;
  /** Why Cloudflare did not draw the widget, for example without a site key. */
  let refused: string | undefined;
  /** Stays `true` once the script has loaded. */
  let loading = false;
  let removed = false;
  /** Whether a call of `execute` has no answer yet. */
  let pending = false;
  /** Whether the widget needs a `reset` before the next call. Otherwise Cloudflare gives the former token again. */
  let executed = false;
  /** Whether the widget that was drawn before had a token. */
  let hadToken = false;
  /** The calls of `getResponsePromise` that wait for a token. */
  let waiting: Call[] = [];

  // With `execution: 'execute'` alone, Cloudflare shows the widget from the start
  const visible = $derived(
    options.size !== 'invisible' &&
      options.appearance !== 'interaction-only' &&
      !(options.appearance === 'execute' && options.execution === 'execute')
  );
  // As text, because an object in the markup is a new one each time
  const parameters = $derived(JSON.stringify({ sitekey: siteKey, ...toParameters(options) }));

  function end(reason: string) {
    for (const { reject } of waiting) reject(new Error(reason));
  }

  function fail(message: string) {
    pending = false;
    end(message);
    onError?.(message);
  }

  async function load() {
    if (loading || removed) return;
    loading = true;
    try {
      const result = await untrack(() => loadTurnstile(nonce));
      if (!removed) api = result;
    } catch (error) {
      loading = false;
      if (!removed) fail((error as Error).message);
    }
  }

  onMount(() => {
    const stop = visible ? whenNear(element, load) : trigger ? waitFor(trigger, load) : void load();
    return () => {
      removed = true;
      stop?.();
      end('turnstile-removed');
    };
  });

  $effect(() => {
    if (!api) return;
    const turnstile = api;
    const values = JSON.parse(parameters);

    return untrack(() => {
      if (hadToken) {
        hadToken = false;
        onExpire?.();
      }

      refused = undefined;
      let id: string | undefined;
      // Cloudflare throws when it is asked about a widget that is gone
      const live =
        <Args extends unknown[], Result>(run: (...args: Args) => Result) =>
        (...args: Args) =>
          widget?.id === id ? run(...args) : undefined;
      try {
        id = turnstile.render(element, {
          ...values,
          callback: live((token: string, preClearanceObtained: boolean) => {
            pending = false;
            for (const { resolve } of waiting) resolve(token);
            onSuccess?.(token, preClearanceObtained);
          }),
          'expired-callback': live(() => onExpire?.()),
          'error-callback': live((code: string) => {
            // Otherwise Cloudflare tries again, and a token can still come
            if (options.retry === 'never') {
              pending = false;
              end(String(code));
            }
            return onError?.(String(code));
          }),
          'timeout-callback': live(() => onTimeout?.()),
          'before-interactive-callback': live(() => onBeforeInteractive?.()),
          'after-interactive-callback': live(() => onAfterInteractive?.()),
          'unsupported-callback': live(() => onUnsupported?.())
        });
      } catch (error) {
        refused = (error as Error).message;
      }
      if (!id) return fail((refused ??= 'Turnstile did not draw a widget'));

      const drawn = id;
      widget = { id, turnstile };
      onWidgetLoad?.(id);
      // The page may have called `execute` in its handler
      if (pending && !executed) start();

      return () => {
        try {
          hadToken = !!turnstile.getResponse(drawn) && !turnstile.isExpired(drawn);
        } catch {
          // The page has removed the widget with its ID
        }
        executed = false;
        widget = undefined;
        turnstile.remove(drawn);
      };
    });
  });

  function start() {
    if (!widget) return load();
    const { id, turnstile } = widget;
    if (executed) turnstile.reset(id);
    executed = true;
    turnstile.execute(id);
  }

  /**
   * Starts the check with `execution: 'execute'`, and loads the script first when it has not loaded yet. It takes the
   * place of a call that has no answer yet, because the server accepts each token once.
   */
  export function execute(): void {
    untrack(() => {
      if (options.execution !== 'execute') return;
      if (refused) return fail(refused);
      if (pending) end('turnstile-replaced');
      pending = true;
      start();
    });
  }

  /**
   * The token, as soon as there is one. The promise rejects after `timeout` milliseconds, when the script fails to
   * load, when `reset` or a later call of `execute` ends the call of `execute` that it waits for, and with
   * `retry: 'never'` also when the check fails.
   */
  export async function getResponsePromise(timeout = 30_000): Promise<string> {
    const token = getResponse();
    if (token && !isExpired()) return token;
    if (removed) throw new Error('turnstile-removed');
    if (refused) throw new Error(refused);
    load();

    let call!: Call;
    let timer!: ReturnType<typeof setTimeout>;
    try {
      return await new Promise<string>((resolve, reject) => {
        waiting.push((call = { resolve, reject }));
        timer = setTimeout(() => reject(new Error('turnstile-timeout')), timeout);
      });
    } finally {
      clearTimeout(timer);
      waiting = waiting.filter((other) => other !== call);
    }
  }

  /** The token, and nothing without one. */
  export function getResponse(): string | undefined {
    return widget?.turnstile.getResponse(widget.id) || undefined;
  }

  /** Clears the token, which the server can check only once, and gets a new one unless `execution` is `execute`. */
  export function reset(): void {
    if (pending) end('turnstile-reset');
    executed = pending = false;
    widget?.turnstile.reset(widget.id);
  }

  export function isExpired(): boolean {
    return !!widget?.turnstile.isExpired(widget.id);
  }
</script>

<div
  bind:this={element}
  {...rest}
  class={className}
  class:turnstile-visible={visible}
  class:compact={options.size === 'compact'}
></div>

<style>
  /* The size of the widget, so that the page does not move when it appears */
  .turnstile-visible {
    min-width: 300px;
    height: 65px;
  }

  .turnstile-visible.compact {
    min-width: 150px;
    height: 140px;
  }
</style>
