import { untrack } from 'svelte';
import { waitFor } from '../load-script.js';
import { show } from './client.js';
import { getProvider } from './context.js';
import type { UseGoogleOneTapLoginOptions } from './types.js';

/**
 * Shows One Tap after the page has loaded. Call it during the initialization of a component inside of
 * `GoogleOAuthProvider`, with a function when the options change, for example `disabled`.
 */
export function useGoogleOneTapLogin(options: UseGoogleOneTapLoginOptions | (() => UseGoogleOneTapLoginOptions)): void {
  const provider = getProvider('useGoogleOneTapLogin');
  const read = () => (typeof options === 'function' ? options() : options);

  // As text, which leaves out the functions, so that a new object with the same values does not open One Tap again
  const settings = $derived.by(() => {
    const { disabled, ...rest } = read();
    return disabled ? undefined : JSON.stringify({ client_id: provider.clientId, ...rest });
  });

  $effect(() => {
    if (!settings) return;
    const parsed = JSON.parse(settings);
    return untrack(() => {
      const { native_callback, intermediate_iframe_close_callback, promptMomentNotification } = read();
      const stop = waitFor('idle', provider.load);
      const remove = show({
        options: { ...parsed, native_callback, intermediate_iframe_close_callback },
        onSuccess: (response) => read().onSuccess(response),
        onError: () => read().onError?.(),
        // Google writes a warning to the console when it gets a listener
        promptMomentNotification: promptMomentNotification && ((moment) => read().promptMomentNotification?.(moment))
      });
      return () => {
        stop();
        remove();
      };
    });
  });
}
