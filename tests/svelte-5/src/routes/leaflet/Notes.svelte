<script lang="ts">
  import { onMount } from 'svelte';

  let { onLog }: { onLog: (entry: string) => void } = $props();
  let text = $state('');
  let wide = $state(false);

  onMount(() => {
    onLog('notes in');
    return () => onLog('notes out');
  });
</script>

<p>Notes</p>
<input aria-label="Text" bind:value={text} />
{#if text}<p style="height: 100px">You wrote {text}</p>{/if}
<button onclick={() => (wide = !wide)}>Widen</button>
{#if wide}<div data-testid="wide" style="width: 260px; height: 1px"></div>{/if}
