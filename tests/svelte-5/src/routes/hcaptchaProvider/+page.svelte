<script lang="ts">
  import { page } from '$app/state';
  import { HCaptchaProvider } from 'svelte-third-parties/hcaptcha';
  import HCaptchaForm from '../../lib/HCaptchaForm.svelte';

  let log = $state<string[]>([]);
</script>

<HCaptchaProvider
  sitekey="key"
  size="invisible"
  rqdata="data"
  trigger={page.url.searchParams.has('trigger') ? 'interaction' : undefined}
  onVerify={(token) => log.push(`verify ${token}`)}
  onError={(error) => log.push(`error ${error}`)}
>
  <HCaptchaForm log={(entry) => log.push(entry)} atOnce={page.url.searchParams.has('atOnce')} />
</HCaptchaProvider>

<output>{log.join(', ')}</output>
