<script lang="ts">
  import posthog from 'posthog-js';
  import { PostHogProvider } from 'svelte-third-parties/posthog';
  import PostHogFlags from '../../lib/PostHogFlags.svelte';
  import Capture from './Capture.svelte';

  if (typeof window !== 'undefined') {
    posthog.init('phc_made_up', {
      api_host: 'https://posthog.example.com',
      defaults: '2026-08-30',
      disable_compression: true,
      request_batching: false,
      opt_out_useragent_filter: true
    });
  }
</script>

<PostHogProvider client={posthog}>
  <Capture />
  <PostHogFlags />
</PostHogProvider>
