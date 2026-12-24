<script lang="ts">
  import { resolve } from '$app/paths';
  import { Turnstile } from 'svelte-third-parties/turnstile';

  let log = $state<string[]>([]);
  let turnstile = $state<Turnstile>();
  let theme = $state<'light' | 'dark'>('light');
  let siteKey = $state('key');
  let shown = $state(true);
  let renders = $state(0);
  let form: HTMLFormElement;
  let id = '';
</script>

<div style="height: 3000px"></div>
<form bind:this={form}>
  {#if shown}
    <Turnstile
      bind:this={turnstile}
      {siteKey}
      options={{ theme, tabIndex: renders * 0 + 3, cData: 'data', responseFieldName: 'token', retryInterval: 9000 }}
      nonce="abc"
      id="captcha"
      class="mine"
      onWidgetLoad={(value) => {
        id = value;
        log.push('drawn');
      }}
      onSuccess={(token, clearance) => log.push(`success ${token} ${clearance}`)}
      onExpire={() => log.push('expire')}
      onError={(error) => {
        log.push(`error ${error}`);
        return true;
      }}
      onTimeout={() => log.push('timeout')}
      onBeforeInteractive={() => log.push('before')}
      onAfterInteractive={() => log.push('after')}
      onUnsupported={() => log.push('unsupported')}
    />
  {/if}
</form>
<Turnstile siteKey="key" options={{ size: 'compact', execution: 'execute' }} nonce="abc" id="compact" />

<button onclick={() => renders++}>Same look</button>
<button onclick={() => (theme = 'dark')}>Dark</button>
<button onclick={() => (siteKey = siteKey ? '' : 'key')}>Toggle key</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => (window as unknown as { turnstile: { remove(id: string): void } }).turnstile.remove(id)}>
  Remove by ID
</button>
<button onclick={() => log.push(`form ${new FormData(form).get('token')}`)}>Read form</button>
<button onclick={() => log.push(`value ${turnstile?.getResponse()} ${turnstile?.isExpired()}`)}>Read value</button>
<button onclick={() => turnstile?.reset()}>Reset</button>
<a href={resolve('/turnstileExecute')}>Execute</a>

<output>{log.join(' | ')}</output>
