<script lang="ts">
  import { useHCaptcha } from 'svelte-third-parties/hcaptcha';

  let { log }: { log: (entry: string) => void } = $props();

  const captcha = useHCaptcha();
</script>

<p>{[captcha.sitekey, captcha.ready, String(captcha.token), String(captcha.error)].join(' | ')}</p>
<button onclick={async () => log(`answer ${await captcha.executeInstance()}`)}>Send</button>
<button onclick={async () => log(`answer ${await captcha.executeInstance({ rqdata: 'own' })}`)}>Send with data</button>
<button onclick={() => captcha.resetInstance()}>Reset</button>
