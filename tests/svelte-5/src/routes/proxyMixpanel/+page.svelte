<script lang="ts">
  import { mixpanel, MixpanelProvider } from 'svelte-third-parties/mixpanel';

  const config = {
    api_host: '/heron',
    api_routes: {
      track: 'events',
      engage: 'engage',
      groups: 'groups',
      record: 'record',
      flags: 'flags',
      settings: 'settings'
    },
    batch_flush_interval_ms: 300,
    flags: true,
    record_min_ms: 0
  };
  let color = $state('');
  let late = $state('');
</script>

<MixpanelProvider token="made-up" {config} />

<button onclick={async () => (color = await mixpanel.flags.get_variant_value('color', 'control'))}>Color</button>
<button
  onclick={() => {
    mixpanel.identify('visitor');
    mixpanel.people.set({ size: 'L' });
    mixpanel.get_group('company', 'acme').set({ seats: 5 });
  }}
>
  Identify
</button>
<button onclick={() => mixpanel.track('Bought', { price: 9 })}>Buy</button>
<button onclick={() => mixpanel.track('Left', {}, { transport: 'sendBeacon', send_immediately: true })}>Leave</button>
<button onclick={async () => (late = await mixpanel.flags.get_variant_value('late', 'control'))}>Late</button>
<button onclick={() => mixpanel.start_session_recording()}>Record</button>
<button onclick={() => mixpanel.stop_session_recording()}>End record</button>
<output data-testid="color">{color}</output>
<output data-testid="late">{late}</output>
