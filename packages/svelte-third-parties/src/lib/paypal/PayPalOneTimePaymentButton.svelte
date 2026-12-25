<script lang="ts">
  import { createSession } from './one-time-payment.svelte.js';
  import type { PayPalOneTimePaymentButtonProps, UsePayPalOneTimePaymentSessionProps } from './types.js';

  let {
    type = 'pay',
    disabled = false,
    ...options
  }: PayPalOneTimePaymentButtonProps & UsePayPalOneTimePaymentSessionProps & { autoRedirect?: never } = $props();

  let element: HTMLElement;

  const session = createSession(
    'PayPalOneTimePaymentButton',
    () => options,
    () => element
  );
  const off = $derived(disabled || session.isPending || !!session.error);

  $effect(() => {
    if (session.error) console.error(session.error);
  });
</script>

<!--
  PayPal draws a real button in the element, which works with the keyboard. `undefined`, because the attribute counts
  whatever its value. The element still gets clicks from scripts when it is disabled.
-->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<paypal-button
  bind:this={element}
  {type}
  disabled={off || undefined}
  onclick={() => {
    if (!off) void session.handleClick();
  }}
></paypal-button>

<style>
  /* The size that PayPal gives it, so that the page does not move when the script has loaded. */
  :where(paypal-button:not(:defined)) {
    display: inline-block;
    width: 225px;
    height: 45px;
    vertical-align: middle;
  }
</style>
