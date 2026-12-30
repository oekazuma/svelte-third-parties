<script lang="ts">
  import { PlausibleProvider } from 'svelte-third-parties/plausible';
  import { PostHogProvider } from 'svelte-third-parties/posthog';
  import { UmamiAnalytics } from 'svelte-third-parties/umami';
  import PostHogFlags from '../../lib/PostHogFlags.svelte';
</script>

<PlausibleProvider src="/tide/script.js" init={{ endpoint: '/tide/event' }} />
<UmamiAnalytics websiteId="made-up" src="/fern/script.js" hostUrl="/fern" />
<PostHogProvider
  apiKey="phc_test"
  options={{
    api_host: '/harbor',
    ui_host: 'https://eu.posthog.com',
    defaults: '2026-08-30',
    disable_compression: true,
    request_batching: false,
    opt_out_useragent_filter: true
  }}
>
  <PostHogFlags />
</PostHogProvider>
