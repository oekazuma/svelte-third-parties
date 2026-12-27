<script lang="ts">
  import { resolve } from '$app/paths';
  import { InstagramEmbed } from 'svelte-third-parties/instagram';

  let log = $state<string[]>([]);
  let url = $state('https://www.instagram.com/p/first/');
  let captioned = $state(false);
  let props = $state.raw<{ width?: number; height?: number }>({});
  let shown = $state(true);
</script>

<div style="height: 3000px"></div>
{#if shown}
  <InstagramEmbed
    {url}
    {captioned}
    {...props}
    class="mine"
    data-testid="post"
    onLoad={() => log.push('load')}
    onError={(error) => log.push(error.message)}
  />
{/if}
<InstagramEmbed
  url="https://www.instagram.com/someone/"
  title="Someone"
  width="300"
  data-testid="profile"
  onError={(error) => log.push(error.message)}
>
  {#snippet fallback()}<p>Hello from Instagram</p>{/snippet}
</InstagramEmbed>

<button onclick={() => (props = { ...props })}>Same props</button>
<button onclick={() => (props = { width: 700 })}>Wide</button>
<button onclick={() => (props = { width: 300 })}>Narrow</button>
<button onclick={() => (props = { height: 200 })}>Low</button>
<button onclick={() => (captioned = true)}>Caption</button>
<button onclick={() => (url = 'https://www.instagram.com/someone/reel/second/?igsh=1')}>Other post</button>
<button onclick={() => (url = 'https://www.instagram.com/p/gone/')}>Deleted post</button>
<button onclick={() => (url = 'https://www.instagram.com/stories/someone/1/')}>Story</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<a href={resolve('/')}>Top</a>

<output>{log.join(', ')}</output>
