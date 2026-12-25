<script lang="ts">
  import { tick } from 'svelte';
  import { page } from '$app/state';
  import { ReCAPTCHA } from 'svelte-third-parties/google-recaptcha';

  let log = $state<string[]>([]);
  let recaptcha = $state<ReCAPTCHA>();
  let shown = $state(true);
  let sitekey = $state('key');
  let badge = $state<'inline' | 'bottomleft'>('inline');
  /** Starts the next call from inside of the callbacks, once each. */
  let again = false;
  const enterprise = $derived(page.url.searchParams.has('enterprise'));

  async function send(name: string, target = recaptcha) {
    try {
      log.push(`${name} ${await target?.executeAsync()}`);
    } catch (error) {
      log.push(`${name} failed: ${(error as Error).message}`);
    }
  }

  function sendAgain(name: string) {
    if (!again) return;
    again = false;
    send(name);
  }

  $effect(() => {
    if (page.url.searchParams.has('effect') && recaptcha) send('effect');
  });

  async function removeAndSend() {
    const target = recaptcha;
    shown = false;
    await tick();
    await send('late', target);
  }
</script>

{#if shown}
  <ReCAPTCHA
    bind:this={recaptcha}
    {sitekey}
    size="invisible"
    {badge}
    {enterprise}
    useRecaptchaNet={enterprise}
    trigger="interaction"
    onChange={(token) => {
      log.push(`change ${token}`);
      sendAgain('again');
    }}
    onErrored={() => {
      log.push('error');
      sendAgain('again');
    }}
  />
{/if}

<button onclick={() => send('first')}>Send</button>
<button onclick={() => (send('first'), send('second'))}>Send twice</button>
<button onclick={() => ((again = true), send('first'))}>Send again from the callback</button>
<button onclick={() => recaptcha?.execute()}>Execute</button>
<button onclick={() => (badge = 'bottomleft')}>Move badge</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={removeAndSend}>Remove and send</button>
<button onclick={() => (sitekey = sitekey ? '' : 'key')}>Toggle key</button>

<output>{log.join(', ')}</output>
