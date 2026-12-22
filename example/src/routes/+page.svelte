<script lang="ts">
  import { sendGAEvent, sendGTMEvent } from 'svelte-third-parties/google';
</script>

<h1>Events</h1>

<button onclick={() => sendGAEvent('event', 'buttonClicked', { value: 'xyz' })}>Send GA event</button>
<button onclick={() => sendGTMEvent({ event: 'buttonClicked', value: 'xyz' })}>Send GTM event</button>
