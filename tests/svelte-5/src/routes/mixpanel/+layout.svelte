<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { mixpanel, MixpanelProvider } from 'svelte-third-parties/mixpanel';
  import Early from './Early.svelte';

  let { children } = $props();

  const has = (name: string) => page.url.searchParams.has(name);
  const later = has('later') ? 'interaction' : undefined;

  let shown = $state(!has('noProvider'));
  let host = $state('mixpanel');
  let loaded = $state('');
  let asked = $state('');
  const autocapture = $state({ pageview: 'full-url' as const, click: false });

  const config = $derived({
    api_host: `https://${host}.example.com`,
    // So that the tests can read what is sent
    api_payload_format: 'json' as const,
    batch_requests: false,
    autocapture: has('autocapture') && autocapture,
    flags: has('flags'),
    record_min_ms: 0,
    consent_mode: has('consent') ? ('require_consent' as const) : null,
    loaded: (client: typeof mixpanel) =>
      (loaded = `${typeof client.get_distinct_id()} ${client.has_opted_in_tracking()}`)
  });

  afterNavigate(() => {
    mixpanel.track_pageview();
  });
</script>

<nav>
  <a href={resolve('/mixpanel')}>First</a>
  <a href={resolve('/mixpanel/next')}>Next</a>
  <button onclick={() => mixpanel.track('Click')}>Track</button>
  <button onclick={() => mixpanel.track('Bought', { price: 9 })}>Buy</button>
  <button onclick={async () => (asked = await mixpanel.flags.get_variant_value('late', 'control'))}>Ask</button>
  <button onclick={() => mixpanel.time_event('Timed')}>Start</button>
  <button onclick={() => mixpanel.track('Timed')}>Stop</button>
  <button onclick={() => mixpanel.time_event('$mp_web_page_view')}>Start view</button>
  <button onclick={() => mixpanel.start_session_recording()}>Record</button>
  <button onclick={() => mixpanel.stop_session_recording()}>End record</button>
  <button onclick={() => mixpanel.opt_in_tracking()}>Accept</button>
  <button onclick={() => (host = 'other')}>Other host</button>
  <button onclick={() => (autocapture.click = true)}>Capture clicks</button>
  <button onclick={() => (shown = !shown)}>Toggle</button>
</nav>
<output data-testid="loaded">{loaded}</output>
<output data-testid="asked">{asked}</output>

{#if shown}
  <MixpanelProvider token={has('noToken') ? '' : 'made-up'} {config} trigger={later}>
    {#if has('early')}<Early />{/if}
    {@render children()}
  </MixpanelProvider>
{/if}

{#if has('two')}
  <MixpanelProvider token="made-up" {config} trigger="interaction" />
{/if}
