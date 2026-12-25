<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { GoogleLogin, googleLogout, GoogleOAuthProvider } from 'svelte-third-parties/google-oauth';
  import GoogleOneTap from '../../lib/GoogleOneTap.svelte';

  let log = $state<string[]>([]);
  let disabled = $state(page.url.searchParams.has('disabled'));
  let renders = $state(0);
  let more = $state(page.url.searchParams.has('more'));
</script>

<GoogleOAuthProvider clientId="id">
  <GoogleOneTap {disabled} {renders} log={(entry) => log.push(entry)} />
  <GoogleLogin
    containerProps={{ id: 'button' }}
    use_fedcm_for_button
    onSuccess={({ credential }) => log.push(`button ${credential}`)}
  />
  {#if more}
    <GoogleLogin containerProps={{ id: 'a' }} ux_mode="redirect" login_uri="/a" onSuccess={() => {}} />
    <GoogleLogin containerProps={{ id: 'b' }} ux_mode="redirect" login_uri="/b" onSuccess={() => {}} />
  {/if}
</GoogleOAuthProvider>

<button onclick={() => (disabled = !disabled)}>Toggle One Tap</button>
<button onclick={() => renders++}>Same options</button>
<button onclick={() => (more = true)}>More buttons</button>
<button onclick={() => googleLogout()}>Log out</button>
<a href={resolve('/googleLogin')}>Buttons</a>

<output>{log.join(' | ')}</output>
