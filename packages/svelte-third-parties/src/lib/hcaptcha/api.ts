import { isOnPage, requestSingle } from '../load-script.js';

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

let ready: Promise<void> | undefined;

/** hCaptcha allows one script per page, also when the options differ. */
export async function loadHCaptcha({ reCaptchaCompat, nonce }: HCaptchaOptions): Promise<HCaptchaApi> {
  const url = new URL('https://js.hcaptcha.com/1/api.js?render=explicit&onload=svelteThirdPartiesHCaptcha');
  if (!reCaptchaCompat) url.searchParams.set('recaptchacompat', 'off');
  ready ??= new Promise((resolve) => (scope.svelteThirdPartiesHCaptcha = resolve));
  try {
    await requestSingle('script[src*="hcaptcha.com/1/api.js"]', () => !!scope.hcaptcha, url, { nonce });
  } catch {
    throw new Error('script-error');
  }
  // hCaptcha works before it calls `onload`, but writes a warning to the console. A script of the page does not call it.
  if (isOnPage(url)) await (ready = Promise.race([ready, new Promise<void>((resolve) => setTimeout(resolve, 3000))]));
  return scope.hcaptcha!;
}
