<script lang="ts">
  import { resolve } from '$app/paths';
  import { sendGAEvent } from 'svelte-third-parties/google';
</script>

<h1>Top</h1>

<a href={resolve('/ga')}>GA</a>
<a href={resolve('/youtube')}>YouTube</a>

<button onclick={() => sendGAEvent('event', 'tooEarly')}>Send GA event</button>
