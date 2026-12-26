<script lang="ts">
  import { getProvider } from './context.js';
  import { createSession, type Method, type SessionOptions } from './payment-session.svelte.js';
  import type { ButtonProps } from './types.js';

  interface Props extends Pick<ButtonProps, 'type' | 'disabled'> {
    /** The name of the component that uses this one. */
    name: string;
    method: Method;
    tag: string;
    /** The way to pay whose button shows itself only when PayPal has said that the visitor can use it. */
    source?: 'paylater' | 'credit';
    options: SessionOptions;
  }

  let { name, method, tag, source, type, disabled = false, options }: Props = $props();

  let element: HTMLElement;

  // They never change
  // svelte-ignore state_referenced_locally
  const guest = tag === 'paypal-basic-card-button';
  // svelte-ignore state_referenced_locally
  const provider = getProvider(name);
  // svelte-ignore state_referenced_locally
  const session = createSession(
    name,
    method,
    () => options,
    // It has no size before PayPal answers, so it never comes near
    source ? undefined : () => element,
    guest ? () => element : undefined
  );
  const off = $derived(disabled || session.isPending || !!session.error);
  const attributes = $derived.by(() => {
    const { countryCode, productCode } = (source && provider.eligiblePaymentMethods?.getDetails(source)) ?? {};
    // `undefined`, because the attribute counts whatever its value
    return { type, countryCode, productCode, disabled: off || undefined };
  });

  $effect(() => {
    if (session.error) console.error(session.error);
  });
</script>

<!--
  PayPal draws a real button in the element, which works with the keyboard. The element still gets clicks from scripts
  when it is disabled.
-->
{#snippet button()}
  <svelte:element
    this={tag}
    bind:this={element}
    {...attributes}
    onclick={() => {
      if (!off) void session.handleClick();
    }}
  ></svelte:element>
{/snippet}

{#if guest}
  <paypal-basic-card-container>{@render button()}</paypal-basic-card-container>
{:else}
  {@render button()}
{/if}

<style>
  /* The size that PayPal gives them, so that the page does not move when the script has loaded. */
  :where(paypal-button:not(:defined), venmo-button:not(:defined), paypal-basic-card-container:not(:defined)) {
    display: inline-block;
    width: 225px;
    height: 45px;
    vertical-align: middle;
  }
</style>
