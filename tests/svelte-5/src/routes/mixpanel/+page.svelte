<script lang="ts">
  import { mixpanel } from 'svelte-third-parties/mixpanel';

  const results = Promise.all([
    mixpanel.flags.get_variant_value('color', 'control'),
    mixpanel.flags.is_enabled('beta'),
    mixpanel.flags.is_enabled('other', true),
    mixpanel.flags.get_all_variants().then((variants) => variants.size)
  ]);
</script>

<svelte:head><title>First page</title></svelte:head>

<h1>First</h1>
<output data-testid="flags">
  {#await results}
    Waiting
  {:then values}
    {JSON.stringify(values)}
  {/await}
</output>
