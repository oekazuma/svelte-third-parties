import { loadScript, type LoadTrigger } from '../load-script.js';

type Choice = 'granted' | 'denied';

export interface ClarityProps {
  /** ID of your project in Clarity. */
  projectId: string;
  /**
   * Consent to assume until `Clarity.consentV2` is called. With `denied` Clarity does not keep cookies. It writes one
   * for a moment when it starts, unless you turn cookies off in the settings of the project.
   */
  defaultConsent?: Choice;
  /** Delays the script. The calls until then wait. By default it loads during hydration. */
  trigger?: LoadTrigger;
  /** CSP nonce for the script element. */
  nonce?: string;
}

type Queue = ((...args: unknown[]) => void) & { q?: unknown[][] };

let chosen = false;

function getClarity(): Queue {
  // Clarity takes the calls out of `q` when it starts, and fails without this function.
  const queue: Queue = (...call) => void (queue.q ??= []).push(call);
  return ((window as { clarity?: Queue }).clarity ??= queue);
}

function clarity(...args: unknown[]): void {
  if (typeof window !== 'undefined') getClarity()(...args);
}

const setConsent = (ad: Choice, analytics: Choice) =>
  clarity('consentv2', { ad_Storage: ad, analytics_Storage: analytics });

export const initClarity = ({ projectId, defaultConsent, trigger, nonce }: ClarityProps) =>
  loadScript(new URL(`https://www.clarity.ms/tag/${projectId}`), { nonce, trigger }, () => {
    getClarity();
    if (defaultConsent && !chosen) setConsent(defaultConsent, defaultConsent);
  });

/** The functions of Clarity. Calls from before the script wait for it. */
export const Clarity = {
  /** Loads Clarity. The component `MicrosoftClarity` does the same. */
  init(projectId: string): void {
    if (typeof window !== 'undefined') initClarity({ projectId });
  },

  /** Adds a tag to filter by in Clarity. It belongs to the current page, so set it again after each navigation. */
  setTag(key: string, value: string | string[]): void {
    clarity('set', key, value);
  },

  /** Gives the visitor an ID of yours, which Clarity hashes. Call it on each page, also after each navigation. */
  identify(customId: string, customSessionId?: string, customPageId?: string, friendlyName?: string): void {
    clarity('identify', customId, customSessionId, customPageId, friendlyName);
  },

  /** @deprecated Microsoft replaces it with `consentV2`. */
  consent(consent = true): void {
    chosen = true;
    clarity('consent', consent);
  },

  /** Tells Clarity what the visitor chose. Without an argument both are granted. */
  consentV2(
    consentOptions: { ad_Storage: Choice; analytics_Storage: Choice } = {
      ad_Storage: 'granted',
      analytics_Storage: 'granted'
    }
  ): void {
    chosen = true;
    setConsent(consentOptions.ad_Storage, consentOptions.analytics_Storage);
  },

  /** Asks Clarity to record this session before others. */
  upgrade(reason: string): void {
    clarity('upgrade', reason);
  },

  /** Sends an event of your own. */
  event(eventName: string): void {
    clarity('event', eventName);
  }
};
