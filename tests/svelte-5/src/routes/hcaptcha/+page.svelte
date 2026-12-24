<script lang="ts">
  import { page } from '$app/state';
  import { HCaptcha } from 'svelte-third-parties/hcaptcha';

  let log = $state<string[]>([]);
  let hcaptcha = $state<HCaptcha>();
  let look = $state.raw<{ sitekey: string; theme: 'light' | 'dark' }>({ sitekey: 'key', theme: 'light' });
  let form: HTMLFormElement;
  // The same for both, because the first one that comes near the viewport loads the script
  const reCaptchaCompat = $derived(page.url.searchParams.has('compat'));
</script>

<div style="height: 3000px"></div>
<form bind:this={form}>
  <HCaptcha
    bind:this={hcaptcha}
    {...look}
    languageOverride="ja"
    tabindex={3}
    {reCaptchaCompat}
    nonce="abc"
    id="captcha"
    class="mine"
    onLoad={() => log.push('load')}
    onReady={() => log.push('ready')}
    onVerify={(token, ekey) => log.push(`verify ${token} ${ekey}`)}
    onExpire={() => log.push('expire')}
    onError={(error) => log.push(`error ${error}`)}
    onOpen={() => log.push('open')}
    onClose={() => log.push('close')}
    onChalExpired={() => log.push('chalexpired')}
  />
</form>
<HCaptcha sitekey="key" size="compact" {reCaptchaCompat} nonce="abc" id="compact" />

<button onclick={() => (look = { ...look, theme: 'dark' })}>Dark</button>
<button onclick={() => (look = { ...look })}>Same look</button>
<button onclick={() => (look = { ...look, sitekey: look.sitekey ? '' : 'key' })}>Toggle key</button>
<button onclick={() => log.push(`form ${new FormData(form).getAll('h-captcha-response')}`)}>Read form</button>
<button onclick={() => log.push(`value ${hcaptcha?.getResponse()} ${hcaptcha?.getRespKey()} ${hcaptcha?.isReady()}`)}>
  Read value
</button>
<button onclick={() => hcaptcha?.resetCaptcha()}>Reset</button>

<output>{log.join(', ')}</output>
