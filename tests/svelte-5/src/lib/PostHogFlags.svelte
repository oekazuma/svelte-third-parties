<script lang="ts">
  import {
    useActiveFeatureFlags,
    useFeatureFlagEnabled,
    useFeatureFlagPayload,
    useFeatureFlagResult,
    useFeatureFlagVariantKey
  } from 'svelte-third-parties/posthog';

  let flag = $state('beta');

  const enabled = useFeatureFlagEnabled(() => flag);
  const withDefault = useFeatureFlagEnabled('unknown', true);
  const variant = useFeatureFlagVariantKey('color');
  const payload = useFeatureFlagPayload('color');
  const result = useFeatureFlagResult('color');
  const active = useActiveFeatureFlags();
</script>

<button onclick={() => (flag = 'off')}>Other flag</button>
<output data-testid="flags">
  {JSON.stringify([enabled.current ?? null, withDefault.current, variant.current ?? null, payload.current ?? null])}
</output>
<output data-testid="result">{JSON.stringify(result.current ?? null)}</output>
<output data-testid="active">{active.current.join()}</output>
