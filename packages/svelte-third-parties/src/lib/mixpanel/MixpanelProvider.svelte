<script lang="ts">
  import { initMixpanel } from './client.js';
  import { setInstance } from './context.js';
  import type { MixpanelProviderProps } from './types.js';

  let { token, config, mixpanel, trigger, children }: MixpanelProviderProps = $props();

  // On the server the functions of an instance fail
  setInstance(() => (typeof window === 'undefined' ? undefined : mixpanel));

  // Not `onMount`: children run theirs before this component, so their calls would come before the start.
  $effect.pre(() => (mixpanel ? undefined : initMixpanel(token, config, trigger)));
</script>

{@render children?.()}
