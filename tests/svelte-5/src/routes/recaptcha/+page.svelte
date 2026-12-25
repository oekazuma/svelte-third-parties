<script lang="ts">
  import { ReCAPTCHA } from 'svelte-third-parties/google-recaptcha';

  let log = $state<string[]>([]);
  let recaptcha = $state<ReCAPTCHA>();
  let sitekey = $state('key');
  let look = $state.raw<{ theme: 'light' | 'dark' }>({ theme: 'light' });
  let expired = $state.raw<() => void>();
  let form: HTMLFormElement;
</script>

<div style="height: 3000px"></div>
<form bind:this={form}>
  <ReCAPTCHA
    bind:this={recaptcha}
    {sitekey}
    {...look}
    hl="ja"
    tabindex={3}
    action="login"
    nonce="abc"
    id="captcha"
    class="mine"
    onChange={(token) => log.push(`change ${token}`)}
    onExpired={expired}
    onErrored={(error) => log.push(`error ${error.message}`)}
  />
</form>
<ReCAPTCHA sitekey="key" size="compact" nonce="abc" id="compact" />

<button onclick={() => (look = { theme: 'dark' })}>Dark</button>
<button onclick={() => (look = { ...look })}>Same look</button>
<button onclick={() => (sitekey = '')}>No key</button>
<button onclick={() => (expired = () => log.push('expired'))}>Own expired</button>
<button onclick={() => log.push(`form ${new FormData(form).getAll('g-recaptcha-response')}`)}>Read form</button>
<button onclick={() => log.push(`value ${recaptcha?.getValue()} of ${recaptcha?.getWidgetId()}`)}>Read value</button>
<button onclick={() => recaptcha?.reset()}>Reset</button>

<output>{log.join(', ')}</output>
