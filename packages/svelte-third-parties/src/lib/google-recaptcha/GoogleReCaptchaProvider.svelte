<script lang="ts">
  import { onMount, untrack, type Snippet } from 'svelte';
  import { waitFor, type LoadTrigger } from '../load-script.js';
  import { loadRecaptcha, removeChallenge, unanswered, type Recaptcha } from './api.js';
  import { setReCaptcha } from './context.js';

  interface Props {
    /** A key that gives a score. It is public. */
    reCaptchaKey: string;
    /** Language code. By default Google uses the language of the browser. */
    language?: string;
    /** Uses reCAPTCHA Enterprise, as the guides of Google do for new keys. */
    useEnterprise?: boolean;
    /** Loads the script from `recaptcha.net`, for visitors who cannot reach `google.com`. */
    useRecaptchaNet?: boolean;
    scriptProps?: {
      /** CSP nonce for the script element. */
      nonce?: string;
    };
    container?: {
      /** Element, or its `id`, that gets the badge. By default the badge is in a corner of the window. */
      element?: string | HTMLElement;
      parameters?: {
        /** Default: `inline` with an `element`, otherwise `bottomright`. */
        badge?: 'bottomright' | 'bottomleft' | 'inline';
        theme?: 'light' | 'dark';
        tabindex?: number;
      };
    };
    /** Loads the script later than during hydration. A call of `executeRecaptcha` loads it at once. */
    trigger?: LoadTrigger;
    children?: Snippet;
  }

  let { reCaptchaKey, language, useEnterprise, useRecaptchaNet, scriptProps, container, trigger, children }: Props =
    $props();

  let api: Promise<Recaptcha> | undefined;
  let widget: { id: number; box: HTMLElement; stopped: Promise<never>; stop: (error: Error) => void } | undefined;
  let removed = false;
  let endLoading!: (error: Error) => void;
  /** Ends the calls that wait for the script, when there is no widget yet that could do so. */
  const removal = new Promise<never>((_, reject) => (endLoading = reject));
  removal.catch(() => {});

  const element = $derived(container?.element);
  // As text, because a new badge ends the calls that wait, and a page may pass a new object with the same values
  const parameters = $derived(
    JSON.stringify({
      sitekey: reCaptchaKey,
      hl: language,
      size: 'invisible',
      theme: container?.parameters?.theme,
      tabindex: container?.parameters?.tabindex,
      badge: container?.parameters?.badge ?? (container?.element ? 'inline' : undefined)
    })
  );

  const gone = () => new Error('The reCAPTCHA provider was removed or changed');

  function load() {
    api ??= loadRecaptcha({ enterprise: useEnterprise, useRecaptchaNet, nonce: scriptProps?.nonce }).catch((error) => {
      api = undefined;
      throw error;
    });
    return api;
  }

  function draw(recaptcha: Recaptcha) {
    if (removed) throw gone();
    // The page may have removed the element around it, for example with a navigation
    if (widget?.box.isConnected) return widget;
    drop();

    const parent = typeof element === 'string' ? document.getElementById(element) : (element ?? document.body);
    if (!parent) throw new Error(`reCAPTCHA found no element with the id "${element}"`);
    const box = document.createElement('div');
    parent.append(box);
    let stop!: (error: Error) => void;
    const stopped = new Promise<never>((_, reject) => (stop = reject));
    stopped.catch(() => {});
    try {
      widget = { id: recaptcha.render(box, JSON.parse(parameters)), box, stopped, stop };
    } catch (error) {
      box.remove();
      throw error;
    }
    return widget;
  }

  function drop() {
    if (!widget) return;
    // Google would answer after 40 seconds, with a token that is not valid
    widget.stop(gone());
    removeChallenge(widget.box);
    widget.box.remove();
    widget = undefined;
  }

  /** Google watches the page from here on. When it fails, the next call tries again and tells why. */
  const prepare = () =>
    void load()
      .then(draw)
      .catch(() => {});

  $effect(() => {
    void [element, parameters];
    if (api) untrack(prepare);
    return drop;
  });

  onMount(() => {
    const cancel = trigger ? waitFor(trigger, prepare) : prepare();
    return () => {
      removed = true;
      endLoading(gone());
      cancel?.();
    };
  });

  setReCaptcha({
    async executeRecaptcha(action) {
      if (removed) throw gone();
      const recaptcha = await Promise.race([untrack(load), removal]);
      const { id, stopped } = draw(recaptcha);
      const answer = recaptcha.execute(id, { action }).then(undefined, () => {
        throw unanswered();
      });
      const token = await Promise.race([answer, stopped]);
      // A key of the other types gives one token, and after that empty ones
      if (!token) throw new Error('reCAPTCHA gave no token. GoogleReCaptchaProvider needs a key that gives a score');
      return token;
    },
    get container() {
      return element;
    }
  });
</script>

{@render children?.()}
