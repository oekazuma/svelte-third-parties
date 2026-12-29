<script lang="ts">
  import { PostHogCaptureOnViewed, PostHogFeature } from 'svelte-third-parties/posthog';

  let clicks = $state(0);
  let items = $state(['One', 'Two']);
</script>

<svelte:head><title>First page</title></svelte:head>

<h1>First</h1>

<PostHogFeature
  flag="color"
  match="blue"
  class="feature"
  onclick={() => clicks++}
  visibilityObserverOptions={{ threshold: clicks ? 0.2 : 0.1 }}
>
  {#snippet children(payload)}
    <button>{payload.text}</button>
  {/snippet}
  {#snippet fallback()}<p>No blue</p>{/snippet}
</PostHogFeature>
<PostHogFeature flag="off" trackView={false}>
  <p>Off is on</p>
  {#snippet fallback()}<p>Off</p>{/snippet}
</PostHogFeature>
<PostHogFeature flag="beta" trackView={false} trackInteraction={false}><button>Beta</button></PostHogFeature>
<output data-testid="clicks">{clicks}</output>

<div style="height: 200vh"></div>
<PostHogCaptureOnViewed name="banner" properties={{ place: 'end' }} id="banner">Banner</PostHogCaptureOnViewed>
<div style="height: 200vh"></div>
<button onclick={() => items.push('Three')}>Add</button>
<PostHogCaptureOnViewed name="list" trackAllChildren id="list">
  {#each items as item (item)}<p>{item}</p>{/each}
</PostHogCaptureOnViewed>
