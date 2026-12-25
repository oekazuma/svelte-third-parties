<script lang="ts">
  import { useGoogleOAuth, useGoogleOneTapLogin } from 'svelte-third-parties/google-oauth';

  let { log, disabled, renders }: { log: (entry: string) => void; disabled: boolean; renders: number } = $props();

  const google = useGoogleOAuth();

  useGoogleOneTapLogin(() => ({
    auto_select: renders >= 0,
    disabled,
    native_callback: renders ? () => log('new') : () => log('old'),
    onSuccess: ({ credential, clientId, select_by }) => log(`one tap ${credential} ${clientId} ${select_by}`),
    onError: () => log('one tap error'),
    promptMomentNotification: (notification) => log(notification.getDismissedReason())
  }));
</script>

<p>{google.clientId} {google.scriptLoadedSuccessfully}</p>
