<script lang="ts">
  import { resolve } from '$app/paths';
  import { GoogleLogin, googleLogout, GoogleOAuthProvider } from 'svelte-third-parties/google-oauth';

  let log = $state<string[]>([]);
  let look = $state.raw<{ theme: 'outline' | 'filled_blue' }>({ theme: 'outline' });
  let clientId = $state('id');
  let shown = $state(true);
</script>

<GoogleOAuthProvider
  {clientId}
  nonce="abc"
  locale="ja"
  onScriptLoadSuccess={() => log.push('loaded')}
  onScriptLoadError={() => log.push('failed')}
>
  <div style="height: 3000px"></div>
  {#if shown}
    <GoogleLogin
      containerProps={{ id: 'large', class: 'mine' }}
      {...look}
      text="signup_with"
      state="here"
      click_listener={() => log.push('click')}
      onSuccess={(response) => log.push(`large ${JSON.stringify(response)}`)}
      onError={() => log.push('error')}
    />
  {/if}
  <GoogleLogin
    containerProps={{ id: 'medium' }}
    size="medium"
    locale="fr"
    onSuccess={({ credential }) => log.push(`medium ${credential}`)}
  />
  <GoogleLogin containerProps={{ id: 'small' }} size="small" type="icon" onSuccess={() => {}} />
</GoogleOAuthProvider>

<button onclick={() => (look = { theme: 'filled_blue' })}>Blue</button>
<button onclick={() => (look = { ...look })}>Same look</button>
<button onclick={() => (clientId = 'other')}>Other client</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<button onclick={() => googleLogout().then(() => log.push(document.cookie))}>Log out</button>
<a href={resolve('/googleOneTap')}>One Tap</a>

<output>{log.join(' | ')}</output>
