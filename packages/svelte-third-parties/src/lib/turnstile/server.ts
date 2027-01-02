import {
  fail,
  findMistake,
  isAllowed,
  isDuration,
  isHostnames,
  isText,
  siteverify,
  type SiteverifyResponse,
  type VerifyFailureReason,
  type VerifyOptions,
  type VerifyResult
} from '../verify-token.js';

/** The [answer of Cloudflare](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). */
export interface TurnstileServerValidationResponse extends SiteverifyResponse {
  /** The `action` from the `options` of the widget. */
  action?: string;
  /** The `cData` from the `options` of the widget. */
  cdata?: string;
  metadata?: { interactive?: boolean; ephemeral_id?: string };
  messages?: string[];
}

export interface VerifyTurnstileOptions extends VerifyOptions {
  /** The secret key of the widget. Never send it to the browser. */
  secretKey: string;
  /** The `action` from the `options` of the widget. */
  expectedAction?: string;
  /** The `cData` from the `options` of the widget. */
  expectedCdata?: string;
  /** The hosts of your site, such as `['example.com']`, without a port. */
  allowedHostnames?: readonly string[] | ReadonlySet<string>;
  /** A UUID. With the same one, Cloudflare answers a second request for the same token like the first. */
  idempotencyKey?: string;
  /** Refuses a token that is older. Cloudflare itself accepts one for five minutes. */
  maxAgeSeconds?: number;
}

export type VerifyTurnstileFailureReason =
  | VerifyFailureReason
  | 'hostname-mismatch'
  | 'action-mismatch'
  | 'cdata-mismatch'
  | 'token-expired';

export type VerifyTurnstileResult = VerifyResult<TurnstileServerValidationResponse, VerifyTurnstileFailureReason>;

/** Asks Cloudflare whether a visitor has passed. It never throws: without a clear yes, `ok` is `false`. */
export async function verifyTurnstileToken(options: VerifyTurnstileOptions): Promise<VerifyTurnstileResult> {
  // JavaScript can leave out the options or pass `null`
  options = Object(options) as VerifyTurnstileOptions;
  const { secretKey, token, expectedAction, expectedCdata, allowedHostnames, idempotencyKey, maxAgeSeconds } = options;
  const mistake = findMistake(options, [secretKey], {
    secretKey: isText,
    expectedAction: isText,
    expectedCdata: isText,
    allowedHostnames: isHostnames,
    idempotencyKey: isText,
    maxAgeSeconds: isDuration
  });
  if (mistake) return mistake;
  if (String(token).length > 2048) return fail('invalid-token');

  const url = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
  const fields = { secret: secretKey, idempotency_key: idempotencyKey };
  const result = await siteverify<TurnstileServerValidationResponse>(url, fields, options);
  if (!result.ok) return result;
  const { data } = result;
  if (allowedHostnames && !isAllowed(data.hostname, allowedHostnames)) return { ...fail('hostname-mismatch'), data };
  if (expectedAction !== undefined && data.action !== expectedAction) return { ...fail('action-mismatch'), data };
  if (expectedCdata !== undefined && data.cdata !== expectedCdata) return { ...fail('cdata-mismatch'), data };
  // Without a date the age is not a number, which is no reason to let somebody pass
  const isFresh = (seconds: number) => Date.now() - Date.parse(data.challenge_ts ?? '') <= seconds * 1000;
  if (maxAgeSeconds !== undefined && !isFresh(maxAgeSeconds)) return { ...fail('token-expired'), data };
  return result;
}
