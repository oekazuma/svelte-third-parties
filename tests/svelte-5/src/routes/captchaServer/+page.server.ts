import { fail } from '@sveltejs/kit';
import { verifyReCaptchaToken } from 'svelte-third-parties/google-recaptcha/server';
import { verifyHCaptchaToken } from 'svelte-third-parties/hcaptcha/server';
import { verifyTurnstileToken } from 'svelte-third-parties/turnstile/server';

/** Stands in for the three services. It accepts the token `good`, whose action is `signup`. */
const fetch: typeof globalThis.fetch = async (_input, init) => {
  const valid = String(init?.body).includes('good');
  return Response.json({
    success: valid,
    action: 'signup',
    tokenProperties: { valid, action: 'signup' },
    riskAnalysis: { score: 0.9 }
  });
};

export const actions = {
  default: async ({ request, getClientAddress }) => {
    const data = await request.formData();
    const shared = { token: data.get('token'), remoteIp: getClientAddress(), fetch };
    const expectedAction = String(data.get('action'));
    const results = await Promise.all([
      verifyTurnstileToken({ ...shared, secretKey: 'secret', expectedAction }),
      verifyHCaptchaToken({ ...shared, secretKey: 'secret', sitekey: 'key' }),
      verifyReCaptchaToken({ ...shared, secretKey: 'secret', expectedAction }),
      verifyReCaptchaToken({
        ...shared,
        projectId: 'shop',
        apiKey: 'key',
        siteKey: 'key',
        expectedAction,
        minScore: 0.5
      })
    ]);
    const answers = results.map((result) => (result.ok ? 'passed' : result.reason)).join(' | ');
    return results.every(({ ok }) => ok) ? { answers } : fail(400, { answers });
  }
};
