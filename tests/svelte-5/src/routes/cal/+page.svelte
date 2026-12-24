<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { Cal, getCalApi, type CalConfig, type CalUi } from 'svelte-third-parties/cal';

  let log = $state<string[]>([]);
  let look = $state.raw<{ calLink: string; calOrigin?: string; config: CalConfig }>({
    calLink: 'ada/first',
    calOrigin: 'https://cal.example.com',
    config: { name: 'Ada', theme: 'light' }
  });
  let ui = $state.raw<CalUi | undefined>({ theme: 'light' });
  let shown = $state(true);
  const namespace = $derived(page.url.searchParams.get('namespace') ?? undefined);

  async function listen() {
    const cal = await getCalApi({ namespace });
    cal('on', { action: 'linkReady', callback: ({ detail }) => log.push(`api ${detail.type}`) });
  }
</script>

<div style="height: 3000px"></div>
{#if shown}
  <Cal
    {...look}
    {namespace}
    {ui}
    nonce="abc"
    id="first"
    class="mine"
    onEvent={(event) => log.push(`first ${event.type}`)}
    onError={(error) => log.push(`error ${error.message}`)}
  />
{/if}
<Cal calLink="ada/second" nonce="abc" id="second" onEvent={(event) => log.push(`second ${event.type}`)} />

<button onclick={() => (look = { ...look, config: { ...look.config } })}>Same link</button>
<button onclick={() => (look = { calLink: 'ada/third', config: look.config })}>Other link</button>
<button onclick={() => (ui = { theme: 'dark' })}>Dark</button>
<button onclick={() => (ui = undefined)}>No look</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={listen}>Listen</button>
<a href={resolve('/calPopup')}>Popup</a>

<output>{log.join(', ')}</output>
