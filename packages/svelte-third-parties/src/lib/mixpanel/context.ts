import type { Mixpanel } from 'mixpanel-browser';
import { getContext, setContext } from 'svelte';
import { mixpanel } from './client.js';

const PROVIDER = Symbol('mixpanel');

export const setInstance = (getInstance: () => Mixpanel | undefined) => setContext(PROVIDER, getInstance);

/**
 * Gives access to the functions of [Mixpanel](https://docs.mixpanel.com/docs/tracking-methods/sdks/javascript): to the
 * instance that `MixpanelProvider` has got, and otherwise to `mixpanel`.
 * Call it during the initialization of a component.
 */
export const useMixpanel = (): Mixpanel =>
  getContext<(() => Mixpanel | undefined) | undefined>(PROVIDER)?.() ?? mixpanel;
