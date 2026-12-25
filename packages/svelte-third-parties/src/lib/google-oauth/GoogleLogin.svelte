<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { whenNear } from '../load-script.js';
  import { show } from './client.js';
  import { getProvider } from './context.js';
  import { useGoogleOneTapLogin } from './one-tap.svelte.js';
  import type { GoogleLoginProps } from './types.js';

  let {
    onSuccess,
    onError,
    promptMomentNotification,
    useOneTap,
    type = 'standard',
    theme,
    size = 'large',
    text,
    shape,
    logo_alignment,
    width,
    locale,
    click_listener,
    state: returned,
    containerProps,
    ...options
  }: GoogleLoginProps = $props();

  const provider = getProvider('GoogleLogin');
  let element: HTMLElement;

  // As text, because all props count as changed when the page spreads a new object with the same values
  const settings = $derived(JSON.stringify({ client_id: provider.clientId, ...options }));
  const look = $derived(
    JSON.stringify({
      type,
      theme,
      size,
      text,
      shape,
      logo_alignment,
      width,
      state: returned,
      locale: locale ?? provider.locale
    })
  );

  useGoogleOneTapLogin(() => ({ ...options, onSuccess, onError, promptMomentNotification, disabled: !useOneTap }));

  onMount(() => whenNear(element, provider.load));

  $effect(() => {
    const parsed = JSON.parse(settings);
    const button = JSON.parse(look);
    return untrack(() => {
      const { native_callback, intermediate_iframe_close_callback } = options;
      return show({
        options: { ...parsed, native_callback, intermediate_iframe_close_callback },
        onSuccess: (response) => onSuccess(response),
        onError: () => onError?.(),
        draw: (id, use) =>
          id.renderButton(element, {
            ...button,
            click_listener: () => {
              use();
              click_listener?.();
            }
          })
      });
    });
  });
</script>

<div
  bind:this={element}
  {...containerProps}
  class={`google-login ${containerProps?.class ?? ''}`}
  class:google-login-large={size === 'large'}
  class:google-login-medium={size === 'medium'}
  class:google-login-small={size === 'small'}
></div>

<style>
  /*
   * The height of the button, so that the page does not move when it appears. Google draws an iframe with negative
   * margins, which would move the elements around it without `flow-root`, and with a light color scheme, which would give
   * it a white background on a dark page. `:where` lets a class of the page replace both.
   */
  :where(.google-login) {
    display: flow-root;
    color-scheme: light;
  }
  .google-login-large {
    min-height: 40px;
  }
  .google-login-medium {
    min-height: 32px;
  }
  .google-login-small {
    min-height: 20px;
  }
</style>
