import {
  fail,
  findMistake,
  isAllowed,
  isHostnames,
  isText,
  post,
  siteverify,
  type SiteverifyResponse,
  type VerifyFailureReason,
  type VerifyOptions,
  type VerifyResult
} from '../verify-token.js';

interface Expected extends VerifyOptions {
  /** The action that the page has asked with, such as `signup` in `executeRecaptcha('signup')`. */
  expectedAction?: string;
  /** The lowest score that passes, from 0 to 1. Google advises to start with 0.5. Without it the score is not looked at. */
  minScore?: number;
  /** The hosts of your site, such as `['example.com']`, without a port. */
  allowedHostnames?: readonly string[] | ReadonlySet<string>;
}

/** For a key of reCAPTCHA Enterprise. */
export interface VerifyReCaptchaAssessmentOptions extends Expected {
  /** The ID of your project in Google Cloud. */
  projectId: string;
  /** An API key of this project. Never send it to the browser. */
  apiKey: string;
  /** The key that the page uses. */
  siteKey: string;
}

/** For an older key, which has a secret key. */
export interface VerifyReCaptchaSecretOptions extends Expected {
  /** Never send it to the browser. */
  secretKey: string;
}

/** A part of the [assessment of Google](https://docs.cloud.google.com/recaptcha/docs/reference/rest/v1/projects.assessments). */
export interface ReCaptchaAssessment {
  name?: string;
  tokenProperties: { valid: boolean; invalidReason?: string; hostname?: string; action?: string; createTime?: string };
  riskAnalysis?: { score?: number; reasons?: string[] };
}

/** The [answer of Google](https://developers.google.com/recaptcha/docs/verify) for an older key. */
export interface ReCaptchaSiteverifyResponse extends SiteverifyResponse {
  /** Only for a key that gives a score, as is `action`. */
  score?: number;
  action?: string;
}

export type VerifyReCaptchaFailureReason = VerifyFailureReason | 'hostname-mismatch' | 'action-mismatch' | 'low-score';

export type VerifyReCaptchaResult<Data = ReCaptchaAssessment | ReCaptchaSiteverifyResponse> = VerifyResult<
  Data,
  VerifyReCaptchaFailureReason
>;

/** A key that belongs to the other way counts as an option that does not exist, and gets named. */
function isAssessment(
  options: VerifyReCaptchaAssessmentOptions | VerifyReCaptchaSecretOptions
): options is VerifyReCaptchaAssessmentOptions {
  const { secretKey, projectId, apiKey, siteKey } = options as Partial<
    VerifyReCaptchaAssessmentOptions & VerifyReCaptchaSecretOptions
  >;
  return secretKey === undefined && [projectId, apiKey, siteKey].some((value) => value !== undefined);
}

async function assess(options: VerifyReCaptchaAssessmentOptions): Promise<VerifyResult<ReCaptchaAssessment>> {
  const { projectId, apiKey, siteKey, token, expectedAction, remoteIp } = options;
  const answer = await post(
    `https://recaptchaenterprise.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/assessments`,
    {
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ event: { token, siteKey, expectedAction, userIpAddress: remoteIp } })
    },
    options
  );
  if (!answer.ok) return answer;
  const data: ReCaptchaAssessment = answer.data;
  if (typeof data?.tokenProperties?.valid !== 'boolean') return fail('invalid-response');
  const { valid, invalidReason } = data.tokenProperties;
  return valid ? { ok: true, data } : { ...fail('siteverify-rejected', [invalidReason]), data };
}

/** Asks Google whether a visitor has passed. It never throws: without a clear yes, `ok` is `false`. */
export async function verifyReCaptchaToken(
  options: VerifyReCaptchaAssessmentOptions
): Promise<VerifyReCaptchaResult<ReCaptchaAssessment>>;
export async function verifyReCaptchaToken(
  options: VerifyReCaptchaSecretOptions
): Promise<VerifyReCaptchaResult<ReCaptchaSiteverifyResponse>>;
export async function verifyReCaptchaToken(
  options: VerifyReCaptchaAssessmentOptions | VerifyReCaptchaSecretOptions
): Promise<VerifyReCaptchaResult> {
  // JavaScript can leave out the options or pass `null`
  options = Object(options) as typeof options;
  const { expectedAction, minScore, allowedHostnames } = options;
  const checks = {
    expectedAction: isText,
    minScore: (value: unknown) => typeof value === 'number' && value >= 0 && value <= 1,
    allowedHostnames: isHostnames
  };
  let result: VerifyResult<ReCaptchaAssessment | ReCaptchaSiteverifyResponse>;
  let found: { hostname?: string; action?: string; score?: number };
  if (isAssessment(options)) {
    const mistake = findMistake(options, [options.projectId, options.apiKey], {
      ...checks,
      // `encodeURIComponent` throws for half of a surrogate pair
      projectId: (value: unknown) => isText(value) && !/\p{Surrogate}/u.test(value),
      apiKey: isText,
      siteKey: isText
    });
    if (mistake) return mistake;
    if (options.siteKey === undefined) return fail('invalid-options', ['siteKey']);
    const assessment = await assess(options);
    if (!assessment.ok) return assessment;
    result = assessment;
    found = { ...assessment.data.tokenProperties, score: assessment.data.riskAnalysis?.score };
  } else {
    const mistake = findMistake(options, [options.secretKey], { ...checks, secretKey: isText });
    if (mistake) return mistake;
    const url = 'https://www.google.com/recaptcha/api/siteverify';
    const answer = await siteverify<ReCaptchaSiteverifyResponse>(url, { secret: options.secretKey }, options);
    if (!answer.ok) return answer;
    result = answer;
    found = answer.data;
  }

  // Google calls a token valid for every action and with every score
  const { data } = result;
  if (allowedHostnames && !isAllowed(found.hostname, allowedHostnames)) return { ...fail('hostname-mismatch'), data };
  if (expectedAction !== undefined && found.action !== expectedAction) return { ...fail('action-mismatch'), data };
  const isEnough = typeof found.score === 'number' && found.score >= (minScore ?? 0);
  if (minScore !== undefined && !isEnough) return { ...fail('low-score'), data };
  return result;
}
