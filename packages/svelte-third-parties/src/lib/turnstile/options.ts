/** The [settings of Cloudflare](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/). */
export interface TurnstileOptions {
  /** `invisible` keeps no room, for a site key of the invisible type. */
  size?: 'normal' | 'compact' | 'flexible' | 'invisible';
  theme?: 'auto' | 'light' | 'dark';
  /** `interaction-only` shows the widget only when the visitor has to do something. */
  appearance?: 'always' | 'execute' | 'interaction-only';
  /** `execute` waits for a call of `execute()`. */
  execution?: 'render' | 'execute';
  /** Language code. The language of the browser by default. */
  language?: string;
  /** Name of the form, which the server gets back. */
  action?: string;
  /** Data that the server gets back. */
  cData?: string;
  tabIndex?: number;
  /** Adds the token to the form. */
  responseField?: boolean;
  responseFieldName?: string;
  retry?: 'auto' | 'never';
  /** Milliseconds. */
  retryInterval?: number;
  refreshExpired?: 'auto' | 'manual' | 'never';
  refreshTimeout?: 'auto' | 'manual' | 'never';
  feedbackEnabled?: boolean;
  offlabelShowPrivacy?: boolean;
  offlabelShowHelp?: boolean;
}

/** Cloudflare writes the names with hyphens, apart from two of them. */
export function toParameters({ size, tabIndex, cData, ...options }: TurnstileOptions) {
  return {
    size: size === 'invisible' ? undefined : size,
    tabindex: tabIndex,
    cData,
    ...Object.fromEntries(
      Object.entries(options).map(([name, value]) => [
        name.replace(/[A-Z]/g, (letter) => `-${letter}`).toLowerCase(),
        value
      ])
    )
  };
}
