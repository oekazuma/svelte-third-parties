<script lang="ts">
  import { onMount } from 'svelte';
  import { useHCaptcha } from 'svelte-third-parties/hcaptcha';

  let { log, atOnce }: { log: (entry: string) => void; atOnce: boolean } = $props();

  const captcha = useHCaptcha();

  const send = async () => log(`answer ${await captcha.executeInstance()}`);

  onMount(async () => {
    if (!atOnce) return;
    captcha.resetInstance();
    await send();
  });
</script>

<p>{[captcha.sitekey, captcha.ready, String(captcha.token), String(captcha.error)].join(' | ')}</p>
<button onclick={send}>Send</button>
<button onclick={() => (send(), send())}>Send twice</button>
<button onclick={async () => log(`answer ${await captcha.executeInstance({ rqdata: 'own' })}`)}>Send with data</button>
<button onclick={() => captcha.resetInstance()}>Reset</button>
