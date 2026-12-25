<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { whenNear } from '../../load-script.js';
  import { getProvider } from './context.js';
  import type {
    OnInitActions,
    PayPalButtonsComponent,
    PayPalButtonsComponentOptions,
    PayPalButtonsComponentProps,
    PayPalError,
    PayPalNamespace
  } from './types.js';

  let {
    class: className = '',
    disabled = false,
    forceReRender,
    children,
    ...options
  }: PayPalButtonsComponentProps = $props();

  const provider = getProvider('PayPalButtons');
  // One from before these buttons, which make PayPal load again
  const failure = provider.error;

  let element: HTMLElement;
  let buttons: PayPalButtonsComponent | undefined;
  let init = $state.raw<OnInitActions>();
  let eligible = $state(true);

  // As text, because a new object with the same values must not close an open payment. Of the functions only their
  // presence counts, because PayPal gets ones that call them.
  const settings = $derived(
    JSON.stringify([
      forceReRender,
      Object.entries(options)
        .filter(([name, value]) => value !== undefined && name !== 'message')
        .map(([name, value]) => [name, typeof value === 'function' ? 'function' : value])
        .sort()
    ])
  );
  const message = $derived(JSON.stringify(options.message));

  function draw({ Buttons }: PayPalNamespace): () => void {
    let live = true;
    // The page can pass the functions for another cart while the visitor pays. Those of the click stay for its payment.
    let payment: PayPalButtonsComponentOptions = options;

    const onError = (error: PayPalError) => {
      if (live && payment.onError) payment.onError(error);
      else console.error(error);
    };
    const given = Object.fromEntries(
      Object.entries(options)
        .filter(([, value]) => value !== undefined)
        .map(([name, value]) => [
          name,
          typeof value === 'function'
            ? (...args: unknown[]) => (payment as Record<string, (...args: unknown[]) => unknown>)[name]?.(...args)
            : value
        ])
    );

    let drawn: PayPalButtonsComponent | undefined;
    try {
      if (!Buttons) throw new Error('svelte-third-parties: PayPalButtons needs "buttons" in the `components` option');
      drawn = Buttons({
        ...given,
        onError,
        onInit(data, actions) {
          if (!live) return;
          init = actions;
          options.onInit?.(data, actions);
        },
        onClick(data, actions) {
          // PayPal takes `disabled` only some time after the buttons are there
          if (disabled) return actions.reject();
          payment = { ...options };
          return payment.onClick?.(data, actions);
        }
      });
      eligible = drawn.isEligible();
      if (eligible) {
        drawn.render(element).catch((error) => {
          if (live) onError(error);
        });
      }
    } catch (error) {
      onError(error as PayPalError);
    }
    buttons = drawn;

    return () => {
      live = false;
      init = undefined;
      buttons = undefined;
      drawn?.close().catch(() => {});
    };
  }

  onMount(() => whenNear(element, () => provider.request(failure)));

  $effect(() => {
    const { error } = provider;
    if (error && error !== failure) untrack(() => (options.onError ?? console.error)(error as PayPalError));
  });

  $effect(() => {
    void settings;
    const { sdk } = provider;
    if (sdk) return untrack(() => draw(sdk));
  });

  $effect(() => {
    const props = { message: message && JSON.parse(message) };
    // There are none at first, and new ones begin with the message
    buttons?.updateProps(props).catch(() => {});
  });

  $effect(() => {
    if (!disabled || !init) return;
    const { disable, enable } = init;
    disable().catch(() => {});
    return () => {
      enable().catch(() => {});
    };
  });
</script>

<div
  bind:this={element}
  class="{className} {disabled ? 'paypal-buttons-disabled' : ''}"
  style:display={eligible ? undefined : 'none'}
></div>
{#if !eligible}{@render children?.()}{/if}

<style>
  :where(.paypal-buttons-disabled) {
    opacity: 0.38;
  }
</style>
