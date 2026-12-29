<script lang="ts">
  import { onMount } from 'svelte';
  import { requestSingle, waitFor, type LoadTrigger } from '../load-script.js';

  interface Props {
    /** Token of your site in Cloudflare Web Analytics. It is in the snippet that Cloudflare shows. */
    token: string;
    /** With `false` only the first page is counted, not the client-side navigations. */
    spa?: boolean;
    /** Delays the script. By default it loads during hydration. */
    trigger?: LoadTrigger;
    /** CSP nonce for the script element. */
    nonce?: string;
  }

  const { token, spa, trigger, nonce }: Props = $props();

  onMount(() => {
    // Cloudflare adds the script by itself to the pages of some sites, with another URL
    const load = () =>
      void requestSingle(
        'script[data-cf-beacon]',
        () => '__cfBeacon' in window,
        new URL('https://static.cloudflareinsights.com/beacon.min.js'),
        { nonce, 'data-cf-beacon': JSON.stringify({ token, spa }) }
      );
    if (trigger) return waitFor(trigger, load);
    load();
  });
</script>
