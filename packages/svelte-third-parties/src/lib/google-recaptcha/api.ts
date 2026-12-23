import { requestScript } from '../load-script.js';

/** The part of `grecaptcha` that the component uses. */
export interface Recaptcha {
  ready(callback: () => void): void;
  render(container: HTMLElement, parameters: Record<string, unknown>): number;
  execute(id: number, options?: { action?: string }): PromiseLike<string>;
  getResponse(id: number): string;
  reset(id: number): void;
}

export interface RecaptchaOptions {
  /** Uses reCAPTCHA Enterprise, as the guides of Google do for new keys. */
  enterprise?: boolean;
  /** Loads the script from `recaptcha.net`, for visitors who cannot reach `google.com`. */
  useRecaptchaNet?: boolean;
  /** CSP nonce for the script element. */
  nonce?: string;
}

const failure = () => new Error('reCAPTCHA failed to load');

/** Google itself rejects without a reason. */
export const unanswered = () => new Error('reCAPTCHA could not reach Google or did not accept the key');

/** Google leaves the challenge, which it adds to the end of the page, also when it is open. */
export function removeChallenge(container: HTMLElement) {
  const name = container.querySelector('iframe')?.name.replace(/^a-/, 'c-');
  const frame = name && document.querySelector(`body > div iframe[name="${CSS.escape(name)}"]`);
  if (frame) frame.closest('body > div')?.remove();
}

/** The script with the code, which the first script adds. `ready` stays silent when it does not load. */
let main: HTMLScriptElement | undefined;
let failed = false;

export async function loadRecaptcha({ enterprise, useRecaptchaNet, nonce }: RecaptchaOptions): Promise<Recaptcha> {
  const host = useRecaptchaNet ? 'www.recaptcha.net' : 'www.google.com';
  const url = new URL(`https://${host}/recaptcha/${enterprise ? 'enterprise' : 'api'}.js?render=explicit`);
  const { target } = await requestScript(url, { nonce }).catch(() => {
    throw failure();
  });

  const { grecaptcha } = window as unknown as { grecaptcha: Recaptcha & { enterprise: Recaptcha } };
  const api = enterprise ? grecaptcha.enterprise : grecaptcha;

  if (failed && main) {
    // A copy, because the browser runs a script element only once
    const script = document.createElement('script');
    for (const { name, value } of main.attributes) script.setAttribute(name, value);
    script.nonce = main.nonce;
    main.replaceWith(script);
    main = script;
    failed = false;
  }
  main ??= document.querySelector<HTMLScriptElement>('script[src*="/recaptcha/releases/"]') ?? undefined;

  await new Promise<void>((resolve, reject) => {
    const fail = () => {
      failed = true;
      reject(failure());
    };
    main?.addEventListener('error', fail);
    // When the page had the first script already, the error may have come before anyone could listen
    const timer = target instanceof HTMLScriptElement ? undefined : setTimeout(fail, 10_000);
    api.ready(() => {
      clearTimeout(timer);
      failed = false;
      resolve();
    });
  });
  return api;
}
