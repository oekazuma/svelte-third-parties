<script lang="ts">
  import { useCalendlyEventListener } from 'svelte-third-parties/calendly';

  let { onevent }: { onevent: (text: string) => void } = $props();

  const log = ({ data }: MessageEvent<{ event: string; payload: object }>) =>
    onevent(`${data.event} ${JSON.stringify(data.payload)}`);

  useCalendlyEventListener({ onEventTypeViewed: log, onEventScheduled: log, onPageHeightResize: log });
</script>
