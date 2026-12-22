<script lang="ts">
  import { GoogleAnalytics, updateConsent, type DefaultConsent } from 'svelte-third-parties/google';

  $effect.pre(() => {
    if (localStorage.getItem('analytics') === 'granted') updateConsent({ analytics_storage: 'granted' });
  });

  const defaultConsent: DefaultConsent[] = [
    { analytics_storage: 'denied', region: ['NO'], wait_for_update: 500 },
    { analytics_storage: 'granted' }
  ];
</script>

<GoogleAnalytics gaId="G-TEST" {defaultConsent} config={{ send_page_view: false }} debugMode />

<button onclick={() => updateConsent({ analytics_storage: 'granted' })}>Accept</button>
