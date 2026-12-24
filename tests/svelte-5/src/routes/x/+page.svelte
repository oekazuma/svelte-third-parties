<script lang="ts">
  import { resolve } from '$app/paths';
  import { Tweet } from 'svelte-third-parties/x';

  let log = $state<string[]>([]);
  let id = $state('20');
  let theme = $state<'light' | 'dark'>('light');
  let props = $state.raw({ width: 325 });
  let shown = $state(true);
</script>

<div style="height: 3000px"></div>
{#if shown}
  <Tweet
    {id}
    {theme}
    {...props}
    lang="ja"
    nonce="abc"
    class="mine"
    data-testid="post"
    onLoad={() => log.push('load')}
    onError={(error) => log.push(error.message)}
  />
{/if}
<Tweet id="30" dnt={false} nonce="abc" data-testid="other">
  {#snippet fallback()}<p>Hello from X</p>{/snippet}
</Tweet>

<button onclick={() => (theme = 'dark')}>Dark</button>
<button onclick={() => (props = { ...props })}>Same props</button>
<button onclick={() => ((id = '30'), (id = '40'))}>Other post</button>
<button onclick={() => (id = '1')}>Deleted post</button>
<button onclick={() => (id = 'abc')}>No ID</button>
<button onclick={() => (shown = !shown)}>Toggle</button>
<a href={resolve('/')}>Top</a>

<output>{log.join(', ')}</output>
