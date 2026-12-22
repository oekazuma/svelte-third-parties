<script lang="ts">
  import { sendMetaEvent } from 'svelte-third-parties/meta';
  import { sendTikTokEvent } from 'svelte-third-parties/tiktok';
</script>

<button onclick={() => sendMetaEvent('track', 'Lead')}>Send Meta event</button>
<button onclick={() => sendTikTokEvent('track', 'Contact')}>Send TikTok event</button>
