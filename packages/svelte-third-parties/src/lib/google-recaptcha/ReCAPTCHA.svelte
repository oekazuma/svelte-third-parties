<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { waitFor, whenNear, type LoadTrigger } from '../load-script.js';
  import { loadRecaptcha, type Recaptcha, type RecaptchaOptions } from './api.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, RecaptchaOptions {
    /** The site key, which is public. */
    sitekey: string;
    /** `invisible` shows no checkbox. Call `executeAsync` or `execute` to start it. */
    size?: 'normal' | 'compact' | 'invisible';
    theme?: 'light' | 'dark';
    tabindex?: number;
    /** Place of the badge of the `invisible` size. */
    badge?: 'bottomright' | 'bottomleft' | 'inline';
    /** [Language code](https://docs.cloud.google.com/recaptcha/docs/language). The language of the browser by default. */
    hl?: string;
    /** [Name of the action](https://docs.cloud.google.com/recaptcha/docs/actions-website), for the reports of Google. */
    action?: string;
    /** Keeps the widget apart from others that are on the page already. */
    isolated?: boolean;
    /** Delays the script of the `invisible` size. The checkbox always loads near the viewport. */
    trigger?: LoadTrigger;
    /** Runs with the token, and with `null` when the token has expired, unless there is an `onExpired`. */
    onChange?: (token: string | null) => void;
    onExpired?: () => void;
    /** Runs when the script fails to load, and when Google cannot be reached or does not accept the key. */
    onErrored?: (error: Error) => void;
    class?: string;
  }

  let {
    sitekey,
    size = 'normal',
    theme,
    tabindex,
    badge,
    hl,
    action,
    isolated,
    enterprise,
    useRecaptchaNet,
    nonce,
    trigger,
    onChange,
    onExpired,
    onErrored,
    class: className = '',
    ...rest
  }: Props = $props();

  let element: HTMLElement;
  let api = $state.raw<Recaptcha>();
  let widget: number | undefined;
  let loading = false;
  let removed = false;
  /** Whether the page wants an answer from a widget that does not exist yet. */
  let requested = false;
  /** Kept here, because Google throws when the page asks for the token of a widget that is gone. */
  let hasToken = false;
  /** Why Google did not create the widget, for example without a site key. */
  let refused: Error | undefined;
  /** The call of `executeAsync` that waits for a token. */
  let waiting: { resolve: (token: string) => void; reject: (error: Error) => void } | undefined;

  // `waiting` ends before the page hears of it, because the page may start the next call in its handler
  function fail(error: Error) {
    requested = false;
    waiting?.reject(error);
    waiting = undefined;
    onErrored?.(error);
  }

  async function load() {
    if (loading || api) return;
    loading = true;
    try {
      const result = await loadRecaptcha({ enterprise, useRecaptchaNet, nonce }).finally(() => (loading = false));
      if (!removed) api = result;
    } catch (error) {
      if (!removed) fail(error as Error);
    }
  }

  function expire() {
    hasToken = false;
    if (onExpired) onExpired();
    else onChange?.(null);
  }

  const gone = () => new Error('The reCAPTCHA component was removed');

  onMount(() => {
    const cancel = size !== 'invisible' ? whenNear(element, load) : trigger ? waitFor(trigger, load) : void load();
    return () => {
      removed = true;
      cancel?.();
      waiting?.reject(gone());
    };
  });

  /** Google leaves the challenge, which it adds to the end of the page, also when it is open. */
  function removeChallenge(container: HTMLElement) {
    const name = container.querySelector('iframe')?.name.replace(/^a-/, 'c-');
    const frame = name && document.querySelector(`body > div iframe[name="${CSS.escape(name)}"]`);
    if (frame) frame.closest('body > div')?.remove();
  }

  $effect(() => {
    if (!api) return;
    const recaptcha = api;
    const parameters = { sitekey, size, theme, tabindex, badge, hl, action, isolated };

    return untrack(() => {
      // The token of the previous widget is gone
      if (hasToken) expire();
      refused = undefined;

      // Google fills an element only once, so each widget gets its own
      const container = document.createElement('div');
      // eslint-disable-next-line svelte/no-dom-manipulating
      element.append(container);
      let id: number;
      try {
        id = recaptcha.render(container, {
          ...parameters,
          callback: (token: string) => {
            hasToken = true;
            waiting?.resolve(token);
            waiting = undefined;
            onChange?.(token);
          },
          'expired-callback': expire,
          'error-callback': () => fail(new Error('reCAPTCHA could not reach Google or did not accept the key'))
        });
      } catch (error) {
        container.remove();
        refused = error as Error;
        fail(refused);
        return;
      }
      widget = id;
      if (requested || waiting) execute();

      return () => {
        widget = undefined;
        removeChallenge(container);
        container.remove();
      };
    });
  });

  /** Starts the check, and loads the script first when it has not loaded yet. `onChange` gets the token. */
  export function execute(): void {
    if (refused) return fail(refused);
    if (!api || widget === undefined) {
      requested = true;
      load();
      return;
    }
    requested = false;
    // Without a reset Google does not answer again
    if (hasToken) reset();
    // It rejects without a reason. `error-callback` runs as well.
    api.execute(widget).then(undefined, () => {});
  }

  /**
   * Starts the check and resolves with the token. Rejects when that fails, when the component is removed, and when
   * a later call takes its place. Google does not tell when the visitor closes the challenge, so it then waits for
   * the next call.
   */
  export function executeAsync(): Promise<string> {
    return new Promise((resolve, reject) => {
      waiting?.reject(new Error('A later call of reCAPTCHA took the place of this one'));
      if (removed) return reject(gone());
      waiting = { resolve, reject };
      execute();
    });
  }

  /** The token, an empty string without one, and `null` when there is no widget yet. */
  export function getValue(): string | null {
    return api && widget !== undefined ? api.getResponse(widget) : null;
  }

  export function getWidgetId(): number | null {
    return widget ?? null;
  }

  /** Clears the token, which the server can check only once. `onChange` does not run. */
  export function reset(): void {
    if (!api || widget === undefined) return;
    hasToken = false;
    api.reset(widget);
  }
</script>

<div
  bind:this={element}
  {...rest}
  class={className}
  class:checkbox={size !== 'invisible'}
  class:compact={size === 'compact'}
></div>

<style>
  /* The size of the widget, so that the page does not move when it appears */
  .checkbox {
    min-width: 304px;
    min-height: 78px;
  }

  .compact {
    min-width: 164px;
    min-height: 144px;
  }
</style>
