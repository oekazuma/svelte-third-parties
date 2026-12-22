<script lang="ts">
  import { YouTubeEmbed, type YouTubePlayerEvents } from 'svelte-third-parties/google';

  let log = $state<string[]>([]);

  const createEvents = (name: string): YouTubePlayerEvents => ({
    onReady: ({ target }) => log.push(`${name} ready ${typeof target.playVideo}`),
    onStateChange: ({ data }) => log.push(`${name} state ${data}`)
  });
  const first = createEvents('first');
  const second = createEvents('second');
  let events = $state.raw(first);
</script>

<YouTubeEmbed videoid="ogfYd705cRs" {events} />

<output>{log.join(', ')}</output>
<button onclick={() => (events = second)}>Change handlers</button>
