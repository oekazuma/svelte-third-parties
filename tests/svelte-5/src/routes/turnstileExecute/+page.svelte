<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { Turnstile } from 'svelte-third-parties/turnstile';

  let log = $state<string[]>([]);
  let turnstile = $state<Turnstile>();
  let theme = $state<'light' | 'dark'>('light');
  let shown = $state(true);

  async function send(timeout?: number) {
    turnstile?.execute();
    await wait(timeout);
  }

  async function wait(timeout?: number) {
    try {
      log.push(`answer ${await turnstile?.getResponsePromise(timeout)}`);
    } catch (error) {
      log.push(String(error));
    }
  }

  $effect(() => {
    if (page.url.searchParams.has('effect') && turnstile) send();
  });
</script>

{#if shown}
  <Turnstile
    bind:this={turnstile}
    siteKey={page.url.searchParams.has('noKey') ? '' : 'key'}
    options={{
      execution: 'execute',
      size: 'invisible',
      theme,
      retry: page.url.searchParams.has('never') ? 'never' : 'auto'
    }}
    trigger={page.url.searchParams.has('trigger') ? 'interaction' : undefined}
    id="captcha"
    onSuccess={(token) => log.push(`success ${token}`)}
    onError={(error) => log.push(`error ${error}`)}
    onWidgetLoad={() => page.url.searchParams.has('atOnce') && send()}
  />
{/if}

<button onclick={() => send()}>Send</button>
<button onclick={() => (send(), send())}>Send twice</button>
<button onclick={() => send(100)}>Send in a hurry</button>
<button onclick={() => wait()}>Wait</button>
<button onclick={() => turnstile?.reset()}>Reset</button>
<button onclick={() => (theme = 'dark')}>Dark</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<a href={resolve('/turnstile')}>Checkbox</a>

<output>{log.join(' | ')}</output>
