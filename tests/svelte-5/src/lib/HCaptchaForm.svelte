<script lang="ts">
  import { onMount } from 'svelte';
  import { useHCaptcha } from 'svelte-third-parties/hcaptcha';

  let { log, atOnce }: { log: (entry: string) => void; atOnce: boolean } = $props();

  const captcha = useHCaptcha();

  onMount(async () => {
    if (!atOnce) return;
    captcha.resetInstance();
    log(`answer ${await captcha.executeInstance()}`);
  });
</script>

<p>{[captcha.sitekey, captcha.ready, String(captcha.token), String(captcha.error)].join(' | ')}</p>
<button onclick={async () => log(`answer ${await captcha.executeInstance()}`)}>Send</button>
<button onclick={async () => log(`answer ${await captcha.executeInstance({ rqdata: 'own' })}`)}>Send with data</button>
<button onclick={() => captcha.resetInstance()}>Reset</button>
