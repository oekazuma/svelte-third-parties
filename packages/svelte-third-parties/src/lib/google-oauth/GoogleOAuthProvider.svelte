<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { loadGoogle, setScriptOptions } from './client.js';
  import { setProvider } from './context.js';

  interface Props {
    /** The [client ID](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), which is public. */
    clientId: string;
    /** CSP nonce for the script and the styles of Google. */
    nonce?: string;
    /** Language code for the buttons and One Tap. The language of the browser by default. */
    locale?: string;
    /** Runs when the script has loaded, which happens when a component needs it. */
    onScriptLoadSuccess?: () => void;
    /** Runs when the script is blocked. The buttons stay empty then. */
    onScriptLoadError?: () => void;
    children?: Snippet;
  }

  let { clientId, nonce, locale, onScriptLoadSuccess, onScriptLoadError, children }: Props = $props();

  let loaded = $state(false);
  let loading: Promise<void> | undefined;
  let removed = false;

  async function start() {
    let failed = false;
    await loadGoogle({ nonce, locale }).catch(() => (failed = true));
    // So that the next component tries again
    if (failed) loading = undefined;
    if (removed) return;
    loaded = !failed;
    // An error in the page must not stop a click that waits for the script
    queueMicrotask(() => (failed ? onScriptLoadError : onScriptLoadSuccess)?.());
  }

  const load = () => (loading ??= start());

  onMount(() => {
    setScriptOptions({ nonce, locale });
    return () => (removed = true);
  });

  setProvider({
    get clientId() {
      return clientId;
    },
    get locale() {
      return locale;
    },
    get scriptLoadedSuccessfully() {
      return loaded;
    },
    load
  });
</script>

{@render children?.()}
