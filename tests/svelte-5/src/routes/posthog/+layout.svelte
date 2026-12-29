<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import type { CaptureResult } from 'posthog-js';
  import { posthog, PostHogProvider } from 'svelte-third-parties/posthog';
  import PostHogFlags from '../../lib/PostHogFlags.svelte';
  import Early from './Early.svelte';

  let { children } = $props();

  const has = (name: string) => page.url.searchParams.has(name);
  const consent = has('consent') && { opt_out_capturing_by_default: true, opt_out_persistence_by_default: true };
  const bootstrap = has('bootstrap') && {
    bootstrap: { featureFlags: { beta: true, color: 'red' }, featureFlagPayloads: { color: { text: 'Early' } } }
  };

  let shown = $state(!has('noProvider'));
  let log = $state<string[]>([]);
  let host = $state('posthog');
  let allowed = $state.raw(/nothing/);

  const options = $derived({
    api_host: `https://${host}.example.com`,
    defaults: '2026-08-30' as const,
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: { url_allowlist: [allowed] },
    // So that the tests can read what is sent, and because PostHog ignores browsers that a program controls
    disable_compression: true,
    request_batching: false,
    opt_out_useragent_filter: true,
    // Changes a state while the components read the flags
    before_send: (event: CaptureResult | null) => {
      if (event) log.push(event.event);
      return event;
    },
    ...consent,
    ...bootstrap
  });

  const allowlist = () => (posthog.config.autocapture as { url_allowlist: RegExp[] }).url_allowlist;

  afterNavigate(() => {
    posthog.capture('$pageview');
  });
</script>

<nav>
  <a href={resolve('/posthog')}>First</a>
  <a href={resolve('/posthog/next')}>Next</a>
  <button onclick={() => posthog.capture('Click', posthog.__loaded ? { autocapture: String(allowlist()) } : {})}>
    Capture
  </button>
  <button onclick={() => (allowed = /everything/)}>Allow</button>
  <button onclick={() => posthog.identify('visitor')}>Identify</button>
  <button onclick={() => posthog.opt_in_capturing()}>Accept</button>
  <button onclick={() => (host = 'other')}>Other host</button>
  <button onclick={() => (shown = !shown)}>Toggle</button>
</nav>
<output data-testid="log">{log.join()}</output>

{#if shown}
  <PostHogProvider
    apiKey={has('noKey') ? '' : 'phc_made_up'}
    {options}
    trigger={has('later') ? 'interaction' : undefined}
  >
    {#if has('early')}<Early />{/if}
    <PostHogFlags />
    {@render children()}
  </PostHogProvider>
{/if}

{#if has('two')}
  <PostHogProvider apiKey="phc_made_up" {options} trigger="interaction" />
{/if}
