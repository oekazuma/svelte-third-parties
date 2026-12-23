<script lang="ts">
  import { tick } from 'svelte';
  import { page } from '$app/state';
  import { ReCAPTCHA } from 'svelte-third-parties/google-recaptcha';

  let log = $state<string[]>([]);
  let recaptcha = $state<ReCAPTCHA>();
  let shown = $state(true);
  let sitekey = $state('key');
  let badge = $state<'inline' | 'bottomleft'>('inline');
  const enterprise = $derived(page.url.searchParams.has('enterprise'));

  async function send(name: string, target = recaptcha) {
    try {
      log.push(`${name} ${await target?.executeAsync()}`);
    } catch (error) {
      log.push(`${name} failed: ${(error as Error).message}`);
    }
  }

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
    onChange={(token) => log.push(`change ${token}`)}
    onErrored={() => log.push('error')}
  />
{/if}

<button onclick={() => send('first')}>Send</button>
<button onclick={() => (send('first'), send('second'))}>Send twice</button>
<button onclick={() => recaptcha?.execute()}>Execute</button>
<button onclick={() => (badge = 'bottomleft')}>Move badge</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={removeAndSend}>Remove and send</button>
<button onclick={() => (sitekey = sitekey ? '' : 'key')}>Toggle key</button>

<output>{log.join(', ')}</output>
