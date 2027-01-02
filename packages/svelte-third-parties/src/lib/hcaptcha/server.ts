import {
  findMistake,
  isText,
  siteverify,
  type SiteverifyResponse,
  type VerifyFailureReason,
  type VerifyOptions,
  type VerifyResult
} from '../verify-token.js';

export interface VerifyHCaptchaOptions extends VerifyOptions {
  /** The secret key of your account. Never send it to the browser. */
  secretKey: string;
  /** The `sitekey` of the widget. With it hCaptcha refuses a token that comes from another one. */
  sitekey?: string;
}

export type VerifyHCaptchaFailureReason = VerifyFailureReason;

export type VerifyHCaptchaResult = VerifyResult<SiteverifyResponse>;

/** Asks hCaptcha whether a visitor has passed. It never throws: without a clear yes, `ok` is `false`. */
export async function verifyHCaptchaToken(options: VerifyHCaptchaOptions): Promise<VerifyHCaptchaResult> {
  // JavaScript can leave out the options or pass `null`
  options = Object(options) as VerifyHCaptchaOptions;
  const { secretKey, sitekey } = options;
  const mistake = findMistake(options, [secretKey], { secretKey: isText, sitekey: isText });
  return mistake ?? siteverify('https://api.hcaptcha.com/siteverify', { secret: secretKey, sitekey }, options);
}
