<script lang="ts">
  import { onMount } from 'svelte';
  import { useMixpanel } from 'svelte-third-parties/mixpanel';

  const mixpanel = useMixpanel();
  const { track } = mixpanel;

  let values = $state('');

  mixpanel.track('First');
  onMount(() => {
    mixpanel.register({ plan: 'pro' });
    mixpanel.identify('visitor');
    mixpanel.people.set({ size: 'L' });
    mixpanel.get_group('company', 'acme').set({ seats: 5 });
    track('Second');
    values = JSON.stringify([
      mixpanel.get_distinct_id(),
      mixpanel.flags.are_flags_ready(),
      mixpanel.flags.get_variant_value_sync('color', 'control'),
      mixpanel.flags.is_enabled_sync('beta'),
      mixpanel.flags.get_all_variants_sync().size
    ]);
  });
</script>

<output data-testid="early">{values}</output>
