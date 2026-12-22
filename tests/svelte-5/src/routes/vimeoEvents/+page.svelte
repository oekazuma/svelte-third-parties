<script lang="ts">
  import { VimeoEmbed, type VimeoPlayerEvents } from 'svelte-third-parties/vimeo';

  let log = $state<string[]>([]);
  let shown = $state(true);
  let embed = $state<VimeoEmbed>();

  const createEvents = (name: string): VimeoPlayerEvents => ({
    play: (data, player) => log.push(`${name} play ${data.seconds} ${typeof player.pause}`),
    pause: () => log.push(`${name} pause`)
  });
  let events = $state.raw(createEvents('first'));

  const pause = () =>
    embed!.getPlayer().then(
      (player) => player.pause(),
      () => log.push('no player')
    );
</script>

{#if shown}<VimeoEmbed bind:this={embed} videoid="22439234" {events} />{/if}

<output>{log.join(', ')}</output>
<button onclick={() => (events = createEvents('second'))}>Change handlers</button>
<button onclick={pause}>Pause</button>
<button onclick={() => (shown = false)}>Remove</button>
