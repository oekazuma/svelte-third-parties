<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { PlausibleProvider, usePlausible } from 'svelte-third-parties/plausible';
  import Early from './Early.svelte';

  const plausible = usePlausible<{ Signup: { plan: string }; Left: never }>();
  const trigger = page.url.searchParams.has('later') ? ('interaction' as const) : undefined;
  const integrity = page.url.searchParams.get('integrity') ?? undefined;

  let enabled = $state(!page.url.searchParams.has('off'));
  let key = $state(0);
  let clicks = $state(0);
  let log = $state<string[]>([]);
  const note = (name: string) => (result: unknown) => log.push(`${name} ${JSON.stringify(result)}`);
</script>

{#key key}
  <PlausibleProvider
    src="https://plausible.io/js/pa-test.js"
    init={{ hashBasedRouting: true, customProperties: (name) => ({ name, clicks }) }}
    {enabled}
    {integrity}
    {trigger}
    nonce="abc"
    scriptProps={{ 'data-domain': 'example.com' }}
  >
    <Early onEnd={note('Early')} />
  </PlausibleProvider>
{/key}

<button
  onclick={() => {
    clicks++;
    plausible('Signup', { props: { plan: 'pro' }, callback: note('Signup') });
  }}>Sign up</button
>
<button onclick={() => plausible('Left')}>Leave</button>
<button onclick={() => (enabled = true)}>Enable</button>
<button onclick={() => key++}>Again</button>
<a href={resolve('/')}>Top</a>

<output>{log.join(', ')}</output>
