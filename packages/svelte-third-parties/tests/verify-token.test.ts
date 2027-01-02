import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { verifyReCaptchaToken } from '#lib/google-recaptcha/server.ts';
import { verifyHCaptchaToken } from '#lib/hcaptcha/server.ts';
import { verifyTurnstileToken } from '#lib/turnstile/server.ts';

const json =
  (data: unknown, status = 200) =>
  () =>
    Promise.resolve(Response.json(data, { status }));
/** Never answers, as a service that is down, until the request is stopped */
const silence = (_url: string, { signal }: RequestInit) =>
  new Promise<Response>((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason)));

const fetched = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const sent = () => Object.fromEntries(new URLSearchParams(String(fetched.mock.lastCall?.[1].body)));
beforeEach(() => {
  fetched.mockReset();
  vi.stubGlobal('fetch', fetched);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// The answers have the form that the real services gave to their public test keys
const PASSED = { success: true, 'error-codes': [], challenge_ts: '2027-01-01T17:09:30.003Z', hostname: 'example.com' };
const turnstile = { secretKey: 'secret', token: 'token' };
const assessment = { projectId: 'my-shop', apiKey: 'api-key', siteKey: 'site-key', token: 'token' };
const assessed = (tokenProperties: object, riskAnalysis = {}) =>
  json({ tokenProperties: { valid: true, hostname: 'example.com', ...tokenProperties }, riskAnalysis });

describe.each([
  ['Turnstile', verifyTurnstileToken, 'https://challenges.cloudflare.com/turnstile/v0/siteverify'],
  ['hCaptcha', verifyHCaptchaToken, 'https://api.hcaptcha.com/siteverify'],
  [
    'reCAPTCHA with a secret key',
    (options: typeof turnstile) => verifyReCaptchaToken(options),
    'https://www.google.com/recaptcha/api/siteverify'
  ]
])('%s', (_name, verify, url) => {
  test('sends the token as a form, and passes on the answer', async () => {
    fetched.mockImplementation(json(PASSED));
    expect(await verify({ ...turnstile, token: 'a+b &c' })).toEqual({ ok: true, data: PASSED });
    expect(fetched.mock.lastCall?.[0]).toBe(url);
    expect(fetched.mock.lastCall?.[1]).toMatchObject({ method: 'POST', redirect: 'manual' });
    expect(sent()).toEqual({ secret: 'secret', response: 'a+b &c' });
  });

  test('refuses what the service refuses, with its codes', async () => {
    const data = { success: false, 'error-codes': ['timeout-or-duplicate', 7] };
    fetched.mockImplementation(json(data));
    const errorCodes = ['timeout-or-duplicate'];
    expect(await verify(turnstile)).toEqual({ ok: false, reason: 'siteverify-rejected', errorCodes, data });
  });

  test.each([undefined, '', ' '])('does not ask without a secret key, such as %j', async (secretKey) => {
    const result = await verify({ ...turnstile, secretKey: secretKey as string });
    expect(result).toEqual({ ok: false, reason: 'invalid-secret', errorCodes: [] });
    expect(fetched).not.toHaveBeenCalled();
  });

  test.each([undefined, null, '', ' ', 7, new File(['x'], 'token')])(
    'does not ask with the token %j',
    async (token) => {
      const result = await verify({ ...turnstile, token: token as string });
      expect(result).toEqual({ ok: false, reason: 'invalid-token', errorCodes: [] });
      expect(fetched).not.toHaveBeenCalled();
    }
  );

  test.each([
    ['a page in place of an answer', () => Promise.resolve(new Response('<html>')), 'invalid-response', undefined],
    ['an answer without a result', json({}), 'invalid-response', undefined],
    ['null', json(null), 'invalid-response', undefined],
    ['"true" as text', json({ success: 'true' }), 'invalid-response', undefined],
    ['a page with an error', () => Promise.resolve(new Response('<html>', { status: 502 })), 'http-error', 502],
    ['a result with an error', json(PASSED, 500), 'http-error', 500],
    ['another address', () => Promise.resolve(new Response(null, { status: 302 })), 'http-error', 302],
    ['no connection', () => Promise.reject(new TypeError('fetch failed')), 'network-error', undefined]
  ])('refuses after %s', async (_what, answer, reason, httpStatus) => {
    fetched.mockImplementation(answer);
    expect(await verify(turnstile)).toEqual({ ok: false, reason, errorCodes: [], ...(httpStatus && { httpStatus }) });
  });

  test('stops waiting after ten seconds', async () => {
    vi.useFakeTimers();
    fetched.mockImplementation(silence);
    const result = verify(turnstile);
    const settled = vi.fn();
    void result.then(settled);
    await vi.advanceTimersByTimeAsync(9_999);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(await result).toMatchObject({ ok: false, reason: 'timeout' });
  });

  test('takes another time limit, a signal and another fetch', async () => {
    const own = vi.fn(silence);
    const options = { ...turnstile, fetch: own as unknown as typeof fetch };
    expect(await verify({ ...options, timeoutMs: 5 } as typeof turnstile)).toMatchObject({ reason: 'timeout' });
    const controller = new AbortController();
    const result = verify({ ...options, signal: controller.signal } as typeof turnstile);
    controller.abort();
    expect(await result).toMatchObject({ ok: false, reason: 'aborted' });
    expect(own).toHaveBeenCalledTimes(2);
    expect(fetched).not.toHaveBeenCalled();
  });

  test('does not ask when the signal has ended already', async () => {
    const result = await verify({ ...turnstile, signal: AbortSignal.abort() } as typeof turnstile);
    expect(result).toMatchObject({ ok: false, reason: 'aborted' });
    expect(fetched).not.toHaveBeenCalled();
  });

  test('leaves no timer behind', async () => {
    vi.useFakeTimers();
    fetched.mockImplementation(json(PASSED));
    await verify(turnstile);
    expect(vi.getTimerCount()).toBe(0);
  });

  test('sends the address of the visitor', async () => {
    fetched.mockImplementation(json(PASSED));
    await verify({ ...turnstile, remoteIp: '203.0.113.7' } as typeof turnstile);
    expect(sent()).toMatchObject({ remoteip: '203.0.113.7' });
  });

  // With a check that is misspelled or not there, everybody would pass
  test.each([
    { region: 'china' },
    { expectedaction: 'signup' },
    { timeoutMs: 0 },
    { timeoutMs: Number.NaN },
    { timeoutMs: 2 ** 31 },
    { remoteIp: '' },
    { remoteIp: null }
  ])('refuses the option %j, and names it', async (option) => {
    const result = await verify({ ...turnstile, ...option } as typeof turnstile);
    expect(result).toEqual({ ok: false, reason: 'invalid-options', errorCodes: Object.keys(option) });
    expect(fetched).not.toHaveBeenCalled();
  });
});

test.each(['__proto__', 'constructor', 'toString'])('an option %s is unknown too', async (name) => {
  const wrong = JSON.parse(`{ "${name}": true }`);
  const failure = { ok: false, reason: 'invalid-options', errorCodes: [name] };
  expect(await verifyTurnstileToken({ ...turnstile, ...wrong })).toEqual(failure);
  expect(await verifyHCaptchaToken({ ...turnstile, ...wrong })).toEqual(failure);
  expect(await verifyReCaptchaToken({ ...turnstile, ...wrong })).toEqual(failure);
  expect(await verifyReCaptchaToken({ ...assessment, ...wrong })).toEqual(failure);
  expect(fetched).not.toHaveBeenCalled();
});

test.each([verifyTurnstileToken, verifyHCaptchaToken, verifyReCaptchaToken])(
  '%o does not throw without options',
  async (verify: (options: never) => Promise<unknown>) => {
    for (const options of [undefined, null]) {
      expect(await verify(options as never)).toEqual({ ok: false, reason: 'invalid-secret', errorCodes: [] });
    }
    expect(fetched).not.toHaveBeenCalled();
  }
);

describe('Turnstile', () => {
  test('tells that the secret key is wrong, which Cloudflare does with the status 400', async () => {
    fetched.mockImplementation(json({ success: false, 'error-codes': ['invalid-input-secret'], messages: [] }, 400));
    const errorCodes = ['invalid-input-secret'];
    expect(await verifyTurnstileToken(turnstile)).toEqual({
      ok: false,
      reason: 'http-error',
      errorCodes,
      httpStatus: 400
    });
  });

  test('does not ask with a token that is longer than those of Cloudflare', async () => {
    fetched.mockImplementation(json(PASSED));
    expect(await verifyTurnstileToken({ ...turnstile, token: 'x'.repeat(2048) })).toMatchObject({ ok: true });
    expect(await verifyTurnstileToken({ ...turnstile, token: 'x'.repeat(2049) })).toMatchObject({
      reason: 'invalid-token'
    });
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  test('sends the key for a second try', async () => {
    fetched.mockImplementation(json(PASSED));
    await verifyTurnstileToken({ ...turnstile, idempotencyKey: 'again' });
    expect(sent()).toMatchObject({ idempotency_key: 'again' });
  });

  test.each([
    [{ expectedAction: 'signup' }, { action: 'signup' }, undefined],
    [{ expectedAction: 'signup' }, { action: 'login' }, 'action-mismatch'],
    [{ expectedAction: 'signup' }, {}, 'action-mismatch'],
    [{ expectedCdata: 'cart' }, { cdata: 'cart' }, undefined],
    [{ expectedCdata: 'cart' }, {}, 'cdata-mismatch'],
    [{ allowedHostnames: ['a.test', 'Example.com'] }, {}, undefined],
    [{ allowedHostnames: new Set(['example.com']) }, { hostname: 'EXAMPLE.com' }, undefined],
    [{ allowedHostnames: ['example.com'] }, { hostname: 'example.com.evil.test' }, 'hostname-mismatch'],
    [{ allowedHostnames: ['example.com'] }, { hostname: undefined }, 'hostname-mismatch'],
    [{ allowedHostnames: ['example.com'] }, { hostname: 7 }, 'hostname-mismatch'],
    [{ maxAgeSeconds: 60 }, { challenge_ts: new Date(Date.now() - 30_000).toISOString() }, undefined],
    [{ maxAgeSeconds: 60 }, { challenge_ts: new Date(Date.now() - 90_000).toISOString() }, 'token-expired'],
    [{ maxAgeSeconds: 60 }, { challenge_ts: 'yesterday' }, 'token-expired'],
    [{ maxAgeSeconds: 60 }, { challenge_ts: undefined }, 'token-expired']
  ])('compares %j with %j', async (options, answer, reason) => {
    const data = { ...PASSED, ...answer };
    fetched.mockImplementation(json(data));
    const expected = reason ? { ok: false, reason, errorCodes: [] } : { ok: true };
    const result = await verifyTurnstileToken({ ...turnstile, ...options });
    expect(result).toEqual({ ...expected, data: JSON.parse(JSON.stringify(data)) });
  });

  test.each([
    { expectedAction: '' },
    { expectedCdata: '' },
    { allowedHostnames: [] },
    { allowedHostnames: 'example.com' },
    { allowedHostnames: [undefined] },
    { maxAgeSeconds: 0 },
    { idempotencyKey: '' }
  ])('refuses the option %j', async (option) => {
    const result = await verifyTurnstileToken({ ...turnstile, ...option } as typeof turnstile);
    expect(result).toEqual({ ok: false, reason: 'invalid-options', errorCodes: Object.keys(option) });
  });
});

test('hCaptcha checks the site key itself', async () => {
  fetched.mockImplementation(json(PASSED));
  await verifyHCaptchaToken({ ...turnstile, sitekey: 'site-key' });
  expect(sent()).toMatchObject({ sitekey: 'site-key' });
  expect(await verifyHCaptchaToken({ ...turnstile, sitekey: '' })).toMatchObject({ errorCodes: ['sitekey'] });
});

describe('reCAPTCHA', () => {
  test('asks for an assessment, without the key in the address', async () => {
    fetched.mockImplementation(assessed({}));
    const options = { ...assessment, expectedAction: undefined, remoteIp: '203.0.113.7' };
    expect(await verifyReCaptchaToken(options)).toMatchObject({ ok: true, data: { tokenProperties: { valid: true } } });
    const [url, init] = fetched.mock.lastCall!;
    expect(url).toBe('https://recaptchaenterprise.googleapis.com/v1/projects/my-shop/assessments');
    expect(init.headers).toEqual({ 'content-type': 'application/json', 'x-goog-api-key': 'api-key' });
    const event = { token: 'token', siteKey: 'site-key', userIpAddress: '203.0.113.7' };
    expect(JSON.parse(String(init.body))).toEqual({ event });
  });

  test('refuses an invalid token, with the reason of Google', async () => {
    fetched.mockImplementation(assessed({ valid: false, invalidReason: 'DUPE' }, { score: 0 }));
    expect(await verifyReCaptchaToken(assessment)).toMatchObject({
      ok: false,
      reason: 'siteverify-rejected',
      errorCodes: ['DUPE']
    });
  });

  test('passes on what Google says about a wrong key', async () => {
    const message = 'API key not valid. Please pass a valid API key.';
    fetched.mockImplementation(json({ error: { code: 400, message, status: 'INVALID_ARGUMENT' } }, 400));
    expect(await verifyReCaptchaToken(assessment)).toEqual({
      ok: false,
      reason: 'http-error',
      errorCodes: [message],
      httpStatus: 400
    });
  });

  test.each([{}, { tokenProperties: null }, { tokenProperties: { valid: 'true' } }])(
    'refuses the answer %j',
    async (answer) => {
      fetched.mockImplementation(json(answer));
      expect(await verifyReCaptchaToken(assessment)).toMatchObject({ ok: false, reason: 'invalid-response' });
    }
  );

  // Google calls a token valid whose action is another one
  test.each<[object, { score?: unknown; action?: string }, string | undefined]>([
    [{ expectedAction: 'signup' }, { action: 'signup' }, undefined],
    [{ expectedAction: 'signup' }, { action: 'login', score: 0.9 }, 'action-mismatch'],
    [{ expectedAction: 'signup' }, { action: '' }, 'action-mismatch'],
    [{ allowedHostnames: ['example.com'] }, {}, undefined],
    [{ allowedHostnames: ['shop.test'] }, {}, 'hostname-mismatch'],
    [{ minScore: 0.5 }, { score: 0.5 }, undefined],
    [{ minScore: 0.5 }, { score: 0.3 }, 'low-score'],
    [{ minScore: 0 }, { score: 0 }, undefined],
    [{ minScore: 0.5 }, {}, 'low-score'],
    [{ minScore: 0.5 }, { score: '0.9' }, 'low-score']
  ])('compares %j with %j, whichever way it has asked', async (options, { score, action, ...rest }, reason) => {
    const expected = reason ? { ok: false, reason, errorCodes: [] } : { ok: true };
    fetched.mockImplementation(json({ ...PASSED, action, score, ...rest }));
    expect(await verifyReCaptchaToken({ ...turnstile, ...options })).toMatchObject(expected);
    fetched.mockImplementation(assessed({ action }, { score }));
    expect(await verifyReCaptchaToken({ ...assessment, ...options })).toMatchObject(expected);
  });

  test.each([
    [{ ...assessment, apiKey: undefined }, 'invalid-secret', []],
    [{ ...assessment, projectId: '' }, 'invalid-secret', []],
    [{ ...assessment, siteKey: undefined }, 'invalid-options', ['siteKey']],
    [{ ...assessment, projectId: '\uD800' }, 'invalid-options', ['projectId']],
    [{ ...turnstile, siteKey: 'site-key' }, 'invalid-options', ['siteKey']],
    [{ ...turnstile, secretKey: undefined, siteKey: 'site-key' }, 'invalid-secret', []],
    [{ ...assessment, token: null }, 'invalid-token', []],
    [{ ...assessment, minScore: 1.5 }, 'invalid-options', ['minScore']],
    [{ ...assessment, minScore: Number.NaN }, 'invalid-options', ['minScore']],
    [{ ...assessment, minScore: '0.5' }, 'invalid-options', ['minScore']]
  ])('does not ask with %j', async (options, reason, errorCodes) => {
    const result = await verifyReCaptchaToken(options as typeof assessment);
    expect(result).toEqual({ ok: false, reason, errorCodes });
    expect(fetched).not.toHaveBeenCalled();
  });
});
