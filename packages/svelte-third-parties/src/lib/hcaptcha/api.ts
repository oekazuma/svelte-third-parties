import { requestScript } from '../load-script.js';

export interface ExecuteOptions {
  /** Returns a promise with the token. */
  async?: boolean;
  /** Data for hCaptcha Enterprise. */
  rqdata?: string;
}

export interface ExecuteResponse {
  /** The token. */
  response: string;
  /** The ID of the challenge, for the reports of hCaptcha. */
  key: string;
}

/** The part of `window.hcaptcha` that the component uses. Every function throws for a widget that is gone. */
export interface HCaptchaApi {
  /** Returns nothing when it does not accept the parameters, and writes the reason to the console. */
  render(container: HTMLElement, parameters: Record<string, unknown>): string | undefined;
  execute(id: string, options?: ExecuteOptions): Promise<ExecuteResponse> | undefined;
  getResponse(id: string): string;
  getRespKey(id: string): string;
  setData(id: string, data: object): void;
  close(id: string): void;
  reset(id: string): void;
  remove(id: string): void;
}

export interface HCaptchaOptions {
  /**
   * Lets hCaptcha take the place of `window.grecaptcha` and add the token to the form as `g-recaptcha-response` as
   * well. reCAPTCHA does not work on such a page.
   */
  reCaptchaCompat?: boolean;
  /** CSP nonce for the script element. */
  nonce?: string;
}

const scope = globalThis as unknown as { hcaptcha?: HCaptchaApi; svelteThirdPartiesHCaptcha?: () => void };

/** hCaptcha allows one script per page, also when the options differ. */
let loading: Promise<HCaptchaApi> | undefined;

async function load({ reCaptchaCompat, nonce }: HCaptchaOptions) {
  const existing = document.querySelector<HTMLScriptElement>('script[src*="hcaptcha.com/1/api.js"]');
  if (existing) {
    if (document.readyState !== 'complete') {
      await new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
    }
    // The page may have added it after its own `load` event. There is no event any more when it has failed before.
    if (!scope.hcaptcha) {
      await new Promise<unknown>((resolve) => {
        existing.addEventListener('load', resolve);
        existing.addEventListener('error', resolve);
        setTimeout(resolve, 3000);
      });
    }
    // `requestScript` adds no script while the page has one with the same URL
    if (!scope.hcaptcha) existing.remove();
  }

  if (!scope.hcaptcha) {
    const url = new URL('https://js.hcaptcha.com/1/api.js?render=explicit&onload=svelteThirdPartiesHCaptcha');
    if (!reCaptchaCompat) url.searchParams.set('recaptchacompat', 'off');
    // hCaptcha is ready some time after the `load` event
    const ready = new Promise<void>((resolve) => (scope.svelteThirdPartiesHCaptcha = resolve));
    await requestScript(url, { nonce });
    await ready;
  }
  return scope.hcaptcha!;
}

export function loadHCaptcha(options: HCaptchaOptions): Promise<HCaptchaApi> {
  loading ??= load(options).catch(() => {
    loading = undefined;
    throw new Error('script-error');
  });
  return loading;
}
