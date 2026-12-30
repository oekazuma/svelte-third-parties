import type { Config, Mixpanel } from 'mixpanel-browser';
import type { Snippet } from 'svelte';
import type { LoadTrigger } from '../load-script.js';

interface WithToken {
  /** The project token. */
  token: string;
  /** The [settings](https://docs.mixpanel.com/docs/tracking-methods/sdks/javascript#library-configuration) of Mixpanel. A change calls `set_config`. */
  config?: Partial<Config>;
  mixpanel?: undefined;
  /** Delays the loading of Mixpanel: `idle` until the page has loaded and the browser is idle, `interaction` until the visitor uses the page. */
  trigger?: LoadTrigger;
}

interface WithInstance {
  /** An instance that the page has started itself, in place of `token`. */
  mixpanel: Mixpanel;
  token?: undefined;
  config?: undefined;
  trigger?: undefined;
}

export type MixpanelProviderProps = (WithToken | WithInstance) & { children?: Snippet };
