<script lang="ts">
  import { InlineWidget, PopupWidget } from 'svelte-third-parties/calendly';
  import CalendlyEvents from '../../lib/CalendlyEvents.svelte';
  import Loading from '../../lib/Loading.svelte';

  let user = $state({ name: 'Ada', email: 'ada@example.com' });
  let eventType = $state('30min');
  let events = $state<string[]>([]);
  let listening = $state(true);
</script>

<InlineWidget
  url="https://calendly.com/you/{eventType}"
  prefill={{ ...user }}
  pageSettings={{ hideGdprBanner: true }}
  iframeTitle="Book a call"
  class="booking"
  style="height: 400px"
/>

<button onclick={() => (user.name = 'Grace')}>Change name</button>
<button onclick={() => (user = { ...user })}>Same name</button>
<button onclick={() => (eventType = eventType === '30min' ? '60min' : '30min')}>Change type</button>
<button onclick={() => (listening = false)}>Stop listening</button>

{#if listening}<CalendlyEvents onevent={(text) => events.push(text)} />{/if}
<output>{events.join('\n')}</output>

<div style="height: 6000px"></div>
<InlineWidget url="https://calendly.com/you/later" LoadingSpinner={Loading} />
<PopupWidget url="https://calendly.com/you/30min" />
