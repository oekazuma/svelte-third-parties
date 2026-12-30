<script lang="ts">
  import mixpanel from 'mixpanel-browser';
  import { MixpanelProvider } from 'svelte-third-parties/mixpanel';
  import Track from './Track.svelte';

  if (typeof window !== 'undefined') {
    mixpanel.init('made-up', {
      api_host: 'https://mixpanel.example.com',
      api_payload_format: 'json',
      batch_requests: false
    });
  }
</script>

<MixpanelProvider {mixpanel}>
  <Track />
</MixpanelProvider>
