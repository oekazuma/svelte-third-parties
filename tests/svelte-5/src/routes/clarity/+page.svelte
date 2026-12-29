<script lang="ts">
  import { page } from '$app/state';
  import { Clarity, MicrosoftClarity } from 'svelte-third-parties/clarity';
  import Early from './Early.svelte';

  const has = (name: string) => page.url.searchParams.has(name);
  const trigger = has('later') ? ('interaction' as const) : undefined;
  const defaultConsent = has('plain') ? undefined : ('denied' as const);

  let shown = $state(!has('off') && !has('init'));

  // As in an app that comes from `@microsoft/clarity`. This also runs on the server.
  if (page.url.searchParams.has('init')) Clarity.init('made-up');
</script>

{#if shown}
  <MicrosoftClarity projectId="made-up" {defaultConsent} {trigger} nonce="abc" />
{/if}
{#if !has('quiet')}<Early />{/if}

<button
  onclick={() => {
    Clarity.setTag('plan', 'pro');
    Clarity.setTag('colors', ['red', 'blue']);
    Clarity.upgrade('checkout');
    Clarity.event('signup');
  }}>Sign up</button
>
<button onclick={() => Clarity.consentV2()}>Agree</button>
<button onclick={() => Clarity.consentV2({ ad_Storage: 'denied', analytics_Storage: 'granted' })}>Agree in part</button>
<button onclick={() => Clarity.consent(false)}>Old way</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
