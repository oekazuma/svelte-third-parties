<script lang="ts">
  import { tick, type ComponentProps, type Snippet } from 'svelte';
  import { setHCaptcha } from './context.js';
  import HCaptcha from './HCaptcha.svelte';

  interface Props extends Pick<
    ComponentProps<typeof HCaptcha>,
    'sitekey' | 'size' | 'theme' | 'languageOverride' | 'reCaptchaCompat' | 'nonce' | 'trigger'
  > {
    /** Data for hCaptcha Enterprise. */
    rqdata?: string;
    onVerify?: (token: string) => void;
    /** Runs with the reason when there is no token, also when the visitor closes the challenge. */
    onError?: (error: string) => void;
    children?: Snippet;
  }

  let { sitekey, rqdata, onVerify, onError, children, ...rest }: Props = $props();

  let captcha: HCaptcha | undefined;
  let ready = $state(false);
  let token = $state<string | null>(null);
  let error = $state<string | null>(null);
  let latest: object;

  function fail(code: string) {
    // The widget is also gone when hCaptcha does not accept a new `sitekey`
    ready = captcha?.isReady() ?? false;
    token = null;
    error = code;
    onError?.(code);
  }

  function resetInstance() {
    token = null;
    captcha?.resetCaptcha();
  }

  $effect(() => {
    if (rqdata) captcha?.setData({ rqdata });
  });

  setHCaptcha({
    get sitekey() {
      return sitekey;
    },
    get ready() {
      return ready;
    },
    get token() {
      return token;
    },
    get error() {
      return error;
    },
    async executeInstance(config) {
      const call = (latest = {});
      if (token) resetInstance();
      error = null;
      const data = config?.rqdata ?? rqdata;
      // The children run their effects before the widget below them is bound
      if (!captcha) await tick();
      try {
        return (await captcha!.execute({ async: true, ...(data && { rqdata: data }) })).response;
      } catch (reason) {
        const code = reason instanceof Error ? reason.message : String(reason);
        // The widget has reported most failures already, and a later call is no failure
        if (latest === call && error !== code) fail(code);
      }
    },
    resetInstance
  });
</script>

{@render children?.()}
<HCaptcha
  bind:this={captcha}
  {...rest}
  {sitekey}
  onReady={() => (ready = true)}
  onVerify={(value) => {
    token = value;
    error = null;
    onVerify?.(value);
  }}
  onExpire={() => (token = null)}
  onError={fail}
/>
