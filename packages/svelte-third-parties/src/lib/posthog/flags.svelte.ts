import type { BootstrapConfig, FeatureFlagResult, JsonType, PostHog } from 'posthog-js';
import { untrack } from 'svelte';
import { getProvider } from './context.js';

/** The name of a flag, or a function that returns it, for one that changes. */
type Flag = string | (() => string);

function follow<Value>(
  name: string,
  flag: Flag,
  read: (client: PostHog, key: string) => Value,
  fromBootstrap: (bootstrap: BootstrapConfig, key: string) => Value
): { readonly current: Value | undefined } {
  const provider = getProvider(name);
  const get = () => {
    const { bootstrap, client } = provider;
    const key = typeof flag === 'function' ? flag() : flag;
    if (bootstrap?.featureFlags && !client?.featureFlags?.hasLoadedFlags) return fromBootstrap(bootstrap, key);
    // To read a flag sends an event, which can run code of the page
    return client && untrack(() => read(client, key));
  };

  // An effect, because that code can change a state. It does not run on the server.
  let value = $state.raw<Value | undefined>();
  let known = $state(false);
  $effect.pre(() => {
    value = get();
    known = true;
  });

  return {
    get current() {
      return known ? value : get();
    }
  };
}

/**
 * Tells as `current` whether a feature flag is on. It is `undefined`, or `defaultValue`, until the flags have arrived
 * and for a flag that does not exist.
 * Call it during the initialization of a component inside of `PostHogProvider`.
 */
export function useFeatureFlagEnabled(flag: Flag): { readonly current: boolean | undefined };
export function useFeatureFlagEnabled(flag: Flag, defaultValue: boolean): { readonly current: boolean };
export function useFeatureFlagEnabled(flag: Flag, defaultValue?: boolean): { readonly current: boolean | undefined } {
  const enabled = follow(
    'useFeatureFlagEnabled',
    flag,
    (client, key) => client.isFeatureEnabled(key),
    ({ featureFlags }, key) => {
      const value = featureFlags?.[key];
      return value === undefined ? undefined : !!value;
    }
  );
  return {
    get current() {
      return enabled.current ?? defaultValue;
    }
  };
}

/**
 * Gives access to the variant of a feature flag as `current`, or to `true` or `false` for a flag without variants.
 * Call it during the initialization of a component inside of `PostHogProvider`.
 */
export const useFeatureFlagVariantKey = (flag: Flag): { readonly current: string | boolean | undefined } =>
  follow(
    'useFeatureFlagVariantKey',
    flag,
    (client, key) => client.getFeatureFlag(key),
    ({ featureFlags }, key) => featureFlags?.[key]
  );

/**
 * Gives access to the payload of a feature flag as `current`. Unlike the others it does not report that the page uses the flag.
 * Call it during the initialization of a component inside of `PostHogProvider`.
 */
export const useFeatureFlagPayload = (flag: Flag): { readonly current: JsonType } =>
  follow<JsonType>(
    'useFeatureFlagPayload',
    flag,
    (client, key) => client.getFeatureFlagResult(key, { send_event: false })?.payload,
    ({ featureFlagPayloads }, key) => featureFlagPayloads?.[key]
  );

/**
 * Gives access to the variant and the payload of a feature flag together as `current`.
 * Call it during the initialization of a component inside of `PostHogProvider`.
 */
export const useFeatureFlagResult = (flag: Flag): { readonly current: FeatureFlagResult | undefined } =>
  follow<FeatureFlagResult | undefined>(
    'useFeatureFlagResult',
    flag,
    (client, key) => client.getFeatureFlagResult(key),
    ({ featureFlags, featureFlagPayloads }, key) => {
      const value = featureFlags?.[key];
      if (value === undefined) return undefined;
      return {
        key,
        enabled: !!value,
        variant: typeof value === 'string' ? value : undefined,
        payload: featureFlagPayloads?.[key]
      };
    }
  );

/**
 * Gives access to the names of all feature flags that are on as `current`.
 * Call it during the initialization of a component inside of `PostHogProvider`.
 */
export function useActiveFeatureFlags(): { readonly current: string[] } {
  const getActive = (flags: Record<string, unknown>) => Object.keys(flags).filter((key) => flags[key]);
  const active = follow(
    'useActiveFeatureFlags',
    '',
    (client) => getActive(client.featureFlags.getFlagVariants()),
    ({ featureFlags }) => getActive(featureFlags ?? {})
  );
  return {
    get current() {
      return active.current ?? [];
    }
  };
}
