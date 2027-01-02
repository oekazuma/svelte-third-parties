/** What every function that checks a token on the server takes. */
export interface VerifyOptions {
  /** The field of the form with the token, as it is: `data.get('…')`. */
  token: unknown;
  /** The address of the visitor, from a source that visitors cannot write to, such as `getClientAddress()`. */
  remoteIp?: string;
  /** How long to wait for the service, in milliseconds. Default: 10,000 */
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Takes the place of the global `fetch`. */
  fetch?: typeof globalThis.fetch;
}

export type VerifyFailureReason =
  | 'invalid-secret'
  | 'invalid-token'
  | 'invalid-options'
  | 'siteverify-rejected'
  | 'http-error'
  | 'invalid-response'
  | 'timeout'
  | 'aborted'
  | 'network-error';

export interface VerifyFailure<Data, Reason> {
  ok: false;
  reason: Reason;
  /** What the service gives as the reason. With `invalid-options`, the names of these options. */
  errorCodes: string[];
  /** The status of the answer, with `http-error`. */
  httpStatus?: number;
  /** The answer of the service, when there is one with a result. */
  data?: Data;
}

export type VerifyResult<Data, Reason = VerifyFailureReason> = { ok: true; data: Data } | VerifyFailure<Data, Reason>;

/** The answer that all of the addresses named `siteverify` have in common. */
export interface SiteverifyResponse {
  success: boolean;
  'error-codes'?: string[];
  /** When the visitor passed, as an ISO date. */
  challenge_ts?: string;
  hostname?: string;
}

type Check = (value: unknown) => boolean;

export const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
/** A longer time than 2^31 - 1 would make a timer fire at once. */
export const isDuration: Check = (value) => typeof value === 'number' && value > 0 && value < 2 ** 31;
export const isHostnames: Check = (value) =>
  (Array.isArray(value) || value instanceof Set) && [...value].length > 0 && [...value].every(isText);

export function fail<Reason>(reason: Reason, errorCodes: unknown[] = [], httpStatus?: number) {
  const codes = errorCodes.filter((code) => typeof code === 'string');
  return { ok: false as const, reason, errorCodes: codes, ...(httpStatus !== undefined && { httpStatus }) };
}

/** Finds what makes it useless to ask the service. An option without a check is misspelled or does not exist. */
export function findMistake(options: VerifyOptions, secrets: unknown[], checks: Record<string, Check>) {
  if (!secrets.every(isText)) return fail('invalid-secret' as const);
  const known: Record<string, Check> = {
    ...checks,
    token: () => true,
    remoteIp: isText,
    timeoutMs: isDuration,
    signal: (value) => value instanceof AbortSignal,
    fetch: (value) => typeof value === 'function'
  };
  const isRight = (name: string, value: unknown) => Object.hasOwn(known, name) && known[name](value);
  const wrong = Object.entries(options).filter(([name, value]) => value !== undefined && !isRight(name, value));
  if (wrong.length > 0)
    return fail(
      'invalid-options' as const,
      wrong.map(([name]) => name)
    );
  if (!isText(options.token)) return fail('invalid-token' as const);
}

/** Every way that does not end with an answer is a failure, so that nobody passes because the service is down. */
export async function post(
  url: string,
  init: RequestInit,
  { timeoutMs = 10_000, signal, fetch = globalThis.fetch }: VerifyOptions
) {
  if (signal?.aborted) return fail('aborted' as const);
  // Node 18, which SvelteKit 2 supports, has no `AbortSignal.any`
  const controller = new AbortController();
  let stopped: 'timeout' | 'aborted' | undefined;
  const stop = (reason: typeof stopped) => {
    stopped ??= reason;
    controller.abort();
  };
  const cancel = () => stop('aborted');
  const timer = setTimeout(stop, timeoutMs, 'timeout');
  signal?.addEventListener('abort', cancel);
  let response: Response | undefined;
  try {
    // Cloudflare does not know `redirect: 'error'`
    response = await fetch(url, { ...init, method: 'POST', redirect: 'manual', signal: controller.signal });
    const data = await response.json();
    if (response.ok) return { ok: true as const, data };
    // A wrong key arrives this way, and only the text says so
    return fail('http-error' as const, [data?.['error-codes'], data?.error?.message].flat(), response.status);
  } catch {
    if (stopped) return fail(stopped);
    if (!response) return fail('network-error' as const);
    return response.ok ? fail('invalid-response' as const) : fail('http-error' as const, [], response.status);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

export async function siteverify<Data extends SiteverifyResponse>(
  url: string,
  fields: Record<string, string | undefined>,
  options: VerifyOptions
): Promise<VerifyResult<Data>> {
  const all = { ...fields, response: options.token, remoteip: options.remoteIp };
  const body = new URLSearchParams(
    Object.entries(all).filter((entry): entry is [string, string] => entry[1] !== undefined)
  );
  const answer = await post(url, { body }, options);
  if (!answer.ok) return answer;
  const data: Data = answer.data;
  if (typeof data?.success !== 'boolean') return fail('invalid-response');
  return data.success ? { ok: true, data } : { ...fail('siteverify-rejected', [data['error-codes']].flat()), data };
}

export function isAllowed(hostname: unknown, allowed: Iterable<string>) {
  return isText(hostname) && [...allowed].some((name) => name.toLowerCase() === hostname.toLowerCase());
}
