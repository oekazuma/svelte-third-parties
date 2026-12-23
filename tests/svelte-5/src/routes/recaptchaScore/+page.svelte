<script lang="ts">
  import { page } from '$app/state';
  import { GoogleReCaptchaProvider, ReCAPTCHA } from 'svelte-third-parties/google-recaptcha';
  import ReCaptchaScore from '../../lib/ReCaptchaScore.svelte';

  let log = $state<string[]>([]);
  let shown = $state(true);
  let place = $state(true);
  let parameters = $state.raw<{ theme: 'light' | 'dark' }>({ theme: 'light' });
  let reCaptchaKey = $state(page.url.searchParams.get('key') ?? 'score');

  const has = (name: string) => page.url.searchParams.has(name);
</script>

{#if has('container') && place}<div id="place"></div>{/if}

{#if shown}
  <GoogleReCaptchaProvider
    {reCaptchaKey}
    language="ja"
    useEnterprise={has('enterprise')}
    useRecaptchaNet={has('enterprise')}
    scriptProps={{ nonce: 'abc' }}
    container={{ element: has('container') ? 'place' : undefined, parameters }}
    trigger={has('trigger') ? 'interaction' : undefined}
  >
    <ReCaptchaScore log={(entry) => log.push(entry)} verify={has('verify')} />
  </GoogleReCaptchaProvider>
{/if}

{#if has('both')}<ReCAPTCHA sitekey="key" size="invisible" />{/if}

<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => (place = !place)}>Toggle place</button>
<button onclick={() => (parameters = { theme: 'dark' })}>Dark</button>
<button onclick={() => (parameters = { ...parameters })}>Same parameters</button>
<button onclick={() => (reCaptchaKey = reCaptchaKey === 'score' ? 'wrong' : 'score')}>Toggle key</button>

<output>{log.join(', ')}</output>
