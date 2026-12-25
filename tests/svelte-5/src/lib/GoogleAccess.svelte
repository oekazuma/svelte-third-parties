<script lang="ts">
  import {
    hasGrantedAllScopesGoogle,
    hasGrantedAnyScopeGoogle,
    useGoogleLogin,
    type OverridableTokenClientConfig
  } from 'svelte-third-parties/google-oauth';

  let { log, scope, name }: { log: (entry: string) => void; scope: string; name: string } = $props();

  const askForToken = useGoogleLogin(() => ({
    scope,
    hint: 'visitor@example.com',
    onSuccess: (response) =>
      log(
        `${name} ${response.access_token} ${hasGrantedAllScopesGoogle(response, 'openid', 'calendar')} ${hasGrantedAnyScopeGoogle(response, 'drive', 'calendar')}`
      ),
    onError: ({ error }) => log(`${name} ${error}`),
    onNonOAuthError: ({ type }) => log(`${name} ${type}`)
  }));

  // An object, as in React
  const askForCode = useGoogleLogin({
    flow: 'auth-code',
    scope: 'calendar',
    overrideScope: true,
    state: 'here',
    onSuccess: ({ code }) => log(code)
  });

  // The types of the callback have to follow the flow here, too
  const askAgain = useGoogleLogin(() => ({
    flow: 'auth-code',
    ux_mode: 'redirect',
    redirect_uri: 'https://example.com/code',
    onSuccess: ({ code }) => log(code)
  }));

  let flow = $state<'implicit' | 'auth-code'>('implicit');
  const askForEither = useGoogleLogin(() => {
    const asked = name;
    return flow === 'auth-code'
      ? { flow, onSuccess: ({ code }) => log(`${asked}: ${code}`) }
      : { onSuccess: ({ access_token }) => log(`${asked}: ${access_token}`) };
  });

  function askForConsent() {
    const config: OverridableTokenClientConfig = { prompt: 'consent', scope: 'drive' };
    askForToken(config);
    // A page can use its object again before the script has loaded
    config.scope = 'calendar';
  }
</script>

<button onclick={() => askForToken()}>Token</button>
<button onclick={askForConsent}>Consent</button>
<button onclick={() => askForCode()}>Code</button>
<button onclick={() => askAgain()}>Redirect</button>
<button onclick={() => askForEither()}>Either</button>
<button onclick={() => (flow = flow === 'implicit' ? 'auth-code' : 'implicit')}>Other flow</button>
