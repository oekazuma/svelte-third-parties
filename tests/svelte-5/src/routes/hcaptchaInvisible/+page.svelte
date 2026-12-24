<script lang="ts">
  import { tick } from 'svelte';
  import { page } from '$app/state';
  import { HCaptcha } from 'svelte-third-parties/hcaptcha';

  let log = $state<string[]>([]);
  let hcaptcha = $state<HCaptcha>();
  let shown = $state(true);
  let sitekey = $state('key');
  /** Starts the next call from inside of the callback, once. */
  let again = false;

  async function send(name: string, target = hcaptcha) {
    try {
      const answer = await target?.execute({ async: true, rqdata: name });
      log.push(`${name} ${answer?.response} ${answer?.key}`);
    } catch (error) {
      log.push(`${name} failed: ${error}`);
    }
  }

  function sendAgain() {
    if (!again) return;
    again = false;
    send('again');
  }

  $effect(() => {
    if (page.url.searchParams.has('effect') && hcaptcha) send('effect');
  });

  async function removeAndSend() {
    const target = hcaptcha;
    shown = false;
    await tick();
    await send('late', target);
  }
</script>

{#if shown}
  <HCaptcha
    bind:this={hcaptcha}
    {sitekey}
    size="invisible"
    trigger="interaction"
    onVerify={(token) => {
      log.push(`verify ${token}`);
      sendAgain();
    }}
    onError={(error) => {
      log.push(`error ${error}`);
      sendAgain();
    }}
    onClose={sendAgain}
    onChalExpired={sendAgain}
  />
{/if}

<button onclick={() => send('first')}>Send</button>
<button onclick={() => (send('first'), send('second'))}>Send twice</button>
<button onclick={() => ((again = true), send('first'))}>Send again from the callback</button>
<button onclick={() => hcaptcha?.execute()}>Execute</button>
<button onclick={() => hcaptcha?.resetCaptcha()}>Reset</button>
<button onclick={() => hcaptcha?.close()}>Close</button>
<button onclick={() => (hcaptcha?.close(), send('second'))}>Close and send</button>
<button onclick={() => hcaptcha?.setData({ rqdata: 'early' })}>Set data</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={removeAndSend}>Remove and send</button>
<button onclick={() => (sitekey = sitekey ? '' : 'key')}>Toggle key</button>

<output>{log.join(', ')}</output>
