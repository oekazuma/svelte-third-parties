<script lang="ts">
  import { GoogleReCaptcha, useGoogleReCaptcha } from 'svelte-third-parties/google-recaptcha';

  let { log, verify }: { log: (entry: string) => void; verify: boolean } = $props();

  const { executeRecaptcha } = useGoogleReCaptcha();

  let action = $state('view');
  let refresh = $state(0);
  let name = $state('verify');

  const send = (action: string) =>
    executeRecaptcha(action).then(
      (token) => log(token),
      (error: Error) => log(`${action} failed: ${error.message}`)
    );
</script>

<button onclick={() => send('login')}>Send</button>
<button onclick={() => (send('one'), send('two'))}>Send two</button>

{#if verify}
  <GoogleReCaptcha
    {action}
    refreshReCaptcha={refresh}
    onVerify={(token) => log(`${name} ${token}`)}
    onError={(error) => log(`${name} failed: ${error.message}`)}
  />
  <button onclick={() => refresh++}>Refresh</button>
  <button onclick={() => (action = 'buy')}>Other action</button>
  <button onclick={() => (name = 'renamed')}>Other handler</button>
{/if}
