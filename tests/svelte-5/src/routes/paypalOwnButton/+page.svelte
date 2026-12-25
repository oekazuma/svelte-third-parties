<script lang="ts">
  import { page } from '$app/state';
  import { PayPalProvider, type PayPalPresentationModeOptions } from 'svelte-third-parties/paypal';
  import PayPalOwnButton from '../../lib/PayPalOwnButton.svelte';

  let log = $state<string[]>([]);
  let shown = $state(true);

  const mode: PayPalPresentationModeOptions = $derived(
    page.url.searchParams.has('redirect') ? { presentationMode: 'redirect', autoRedirect: { enabled: false } } : {}
  );
  const components = $derived(page.url.searchParams.has('venmo') ? ['venmo-payments'] : undefined);
</script>

<PayPalProvider clientId="test" environment="sandbox" {components}>
  {#if shown}
    <PayPalOwnButton {mode} log={(entry) => log.push(entry)} />
  {/if}
</PayPalProvider>

<button onclick={() => (shown = !shown)}>Toggle</button>

<output>{log.join(' | ')}</output>
