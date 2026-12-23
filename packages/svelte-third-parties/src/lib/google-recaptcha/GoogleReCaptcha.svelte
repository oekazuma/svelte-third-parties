<script lang="ts">
  import { untrack } from 'svelte';
  import { useGoogleReCaptcha } from './context.js';

  interface Props {
    /** Gets the token when the component appears, and again when `action` or `refreshReCaptcha` changes. */
    onVerify: (token: string) => void;
    /** Runs when there is no token, for example because of a content blocker. */
    onError?: (error: Error) => void;
    /** Name of the action, for the reports of Google and the check on the server. */
    action?: string;
    /** Any value. Change it to get a new token. */
    refreshReCaptcha?: boolean | string | number | null;
  }

  let { onVerify, onError, action, refreshReCaptcha }: Props = $props();

  const recaptcha = useGoogleReCaptcha();

  $effect(() => {
    void refreshReCaptcha;
    const name = action;
    let current = true;
    untrack(() => recaptcha.executeRecaptcha(name)).then(
      (token) => {
        if (current) onVerify(token);
      },
      (error) => {
        if (current) onError?.(error);
      }
    );
    return () => {
      current = false;
    };
  });
</script>

{#if typeof recaptcha.container === 'string'}<div id={recaptcha.container}></div>{/if}
