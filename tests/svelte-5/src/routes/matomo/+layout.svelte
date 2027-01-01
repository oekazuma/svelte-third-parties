<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { MatomoAnalytics, push, sendEvent, trackPageView } from 'svelte-third-parties/matomo';
  import Early from './Early.svelte';

  let { children } = $props();

  const has = (name: string) => page.url.searchParams.has(name);
  const manual = has('manual');
  const trigger = has('later') ? ('interaction' as const) : undefined;
  const options = has('options')
    ? {
        url: '/stats/',
        jsTrackerFile: 'script.js',
        phpTrackerFile: 'send',
        disableCookies: true,
        enableHeartBeatTimer: true,
        heartBeatTimerInterval: 30,
        onInitialization: () => push(['setUserId', '42'])
      }
    : { url: 'https://matomo.example.com' };
  const consent = has('consent') ? { onInitialization: () => push(['requireConsent']) } : {};

  let shown = $state(!has('off'));

  afterNavigate(({ type }) => {
    if (type !== 'enter' || manual) trackPageView();
  });
</script>

{#if shown}
  <MatomoAnalytics siteId="7" {...options} {...consent} auto={manual ? false : undefined} {trigger} nonce="abc" />
{/if}
<Early />

<button onclick={() => sendEvent({ category: 'Newsletter', action: 'Sign up', name: 'Footer', value: 3 })}>
  Sign up
</button>
<button onclick={() => trackPageView({ href: '/other', documentTitle: 'Other' })}>Page view</button>
<button onclick={() => push(['setConsentGiven'])}>Accept</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<a href={resolve('/matomo/next')}>Next</a>
<a href={resolve('/matomo')}>First</a>

{@render children()}
