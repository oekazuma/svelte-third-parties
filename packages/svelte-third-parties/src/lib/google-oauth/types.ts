import type { HTMLAttributes } from 'svelte/elements';

/** What Google returns after a sign-in. Check `credential` on the server before you trust it. */
export interface CredentialResponse {
  /** The [ID token](https://developers.google.com/identity/gsi/web/reference/js-reference#credential). */
  credential: string;
  clientId?: string;
  /** [How the visitor has signed in](https://developers.google.com/identity/gsi/web/reference/js-reference#select_by). */
  select_by?: string;
  /** The `state` of the button. */
  state?: string;
}

/** As in `@react-oauth/google`. */
export type GoogleCredentialResponse = CredentialResponse;

/** Tells what has become of One Tap. Chrome can send it up to a minute late. */
export interface PromptMomentNotification {
  isSkippedMoment(): boolean;
  isDismissedMoment(): boolean;
  getDismissedReason(): 'credential_returned' | 'cancel_called' | 'flow_restarted';
  getMomentType(): 'display' | 'skipped' | 'dismissed';
  /** @deprecated Chrome does not tell. */
  getSkippedReason(): 'auto_cancel' | 'user_cancel' | 'tap_outside' | 'issuing_failed';
  /** @deprecated Chrome does not tell. */
  isDisplayMoment(): boolean;
  /** @deprecated Chrome does not tell. */
  isDisplayed(): boolean;
  /** @deprecated Chrome does not tell. */
  isNotDisplayed(): boolean;
  /** @deprecated Chrome does not tell. */
  getNotDisplayedReason(): string;
}

export type MomentListener = (notification: PromptMomentNotification) => void;
export type Context = 'signin' | 'signup' | 'use';
export type UxMode = 'popup' | 'redirect';

/** The [settings of Google](https://developers.google.com/identity/gsi/web/reference/js-reference#IdConfiguration). */
export interface IdConfiguration {
  /** Signs visitors in without a click when they have done so before. */
  auto_select?: boolean;
  /** Closes One Tap on a click next to it. Default: `true`. */
  cancel_on_tap_outside?: boolean;
  /** `id` of the element that contains One Tap. Chrome chooses the place itself. */
  prompt_parent_id?: string;
  /** Title of One Tap. */
  context?: Context;
  color_scheme?: 'default' | 'light' | 'dark';
  /** `redirect` sends the visitor to Google and the credential to `login_uri` on your server. Default: `popup`. */
  ux_mode?: UxMode;
  /** Has to be one of the authorized redirect URIs of the client ID. */
  login_uri?: string;
  /** A random string that comes back in the ID token. Not the nonce of a Content Security Policy. */
  nonce?: string;
  /** Email address or ID of the visitor, to skip the choice of an account. */
  login_hint?: string;
  /** Domain of a Google Workspace. Check it on the server as well. */
  hd?: string;
  /** Former name of `hd`. */
  hosted_domain?: string;
  essential_claims?: string;
  /** Domain that shares the state of One Tap with its subdomains. */
  state_cookie_domain?: string;
  itp_support?: boolean;
  /** Lets Chrome show the choice of the account after a click on the button. */
  use_fedcm_for_button?: boolean;
  /** Signs visitors in without the choice of an account. Needs `use_fedcm_for_button`. */
  button_auto_select?: boolean;
  /** @deprecated Google ignores it. */
  use_fedcm_for_prompt?: boolean;
  allowed_parent_origin?: string | string[];
  intermediate_iframe_close_callback?: () => void;
  native_login_uri?: string;
  native_callback?: (response: { id: string; password: string }) => void;
}

/** The [look of the button](https://developers.google.com/identity/gsi/web/reference/js-reference#GsiButtonConfiguration). */
export interface GsiButtonConfiguration {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black' | 'outline_dark';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  /** Pixels, 400 at most. */
  width?: string | number;
  /** Language code. Default: the `locale` of the provider, and without it the language of the browser. */
  locale?: string;
  click_listener?: () => void;
  /** Comes back with the credential. */
  state?: string;
}

export interface SignInHandlers {
  onSuccess: (response: CredentialResponse) => void;
  /** Runs when Google answers without a credential. It does not tell that the visitor has closed the window. */
  onError?: () => void;
  /** Tells what has become of One Tap. */
  promptMomentNotification?: MomentListener;
}

export interface GoogleLoginProps extends IdConfiguration, GsiButtonConfiguration, SignInHandlers {
  /** Shows One Tap as well. */
  useOneTap?: boolean;
  /** Attributes of the element around the button. */
  containerProps?: Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & { class?: string };
}

export interface UseGoogleOneTapLoginOptions extends IdConfiguration, SignInHandlers {
  /** Closes One Tap or does not show it, for example when the visitor has signed in. */
  disabled?: boolean;
}

export type ErrorCode =
  | 'invalid_request'
  | 'access_denied'
  | 'unauthorized_client'
  | 'unsupported_response_type'
  | 'invalid_scope'
  | 'server_error'
  | 'temporarily_unavailable';

interface OAuthError {
  /** A refusal of the visitor can also arrive as `popup_closed` in `onNonOAuthError`. */
  error?: ErrorCode;
  error_description?: string;
  error_uri?: string;
}

/** The [answer with a token](https://developers.google.com/identity/oauth2/web/reference/js-reference#TokenResponse). */
export interface TokenResponse extends OAuthError {
  access_token: string;
  /** Seconds until the token expires. */
  expires_in: number;
  /** Domain of the Google Workspace of the visitor. */
  hd?: string;
  prompt: string;
  token_type: string;
  /** What the visitor has allowed, separated by spaces. It can be less than you have asked for. */
  scope: string;
  state?: string;
}

/** The [answer with a code](https://developers.google.com/identity/oauth2/web/reference/js-reference#CodeResponse). */
export interface CodeResponse extends OAuthError {
  /** For your server, which exchanges it for tokens. */
  code: string;
  /** What the visitor has allowed, separated by spaces. It can be less than you have asked for. */
  scope: string;
  state?: string;
}

export interface NonOAuthError {
  /** `unknown` also when the script of Google is blocked. */
  type: 'popup_failed_to_open' | 'popup_closed' | 'unknown';
}

interface AccessRequest {
  /** Adds what the visitor has allowed before. Default: `true`. */
  include_granted_scopes?: boolean;
  /** Email address or ID of the visitor, to skip the choice of an account. */
  login_hint?: string;
  /** Former name of `login_hint`. */
  hint?: string;
  /** Comes back with the answer. */
  state?: string;
  /** @deprecated Google ignores it. */
  enable_serial_consent?: boolean;
}

interface ClientConfig extends AccessRequest {
  /** Domain of a Google Workspace. */
  hd?: string;
  /** Former name of `hd`. */
  hosted_domain?: string;
}

/** The [settings for a token](https://developers.google.com/identity/oauth2/web/reference/js-reference#TokenClientConfig). */
export interface TokenClientConfig extends ClientConfig {
  /** Default: `select_account`. With an empty string Google does not ask for the permission again. */
  prompt?: '' | 'none' | 'consent' | 'select_account';
}

/** The [settings for a code](https://developers.google.com/identity/oauth2/web/reference/js-reference#CodeClientConfig). */
export interface CodeClientConfig extends ClientConfig {
  /** `redirect` replaces the page with that of Google, which sends the code to `redirect_uri`. Default: `popup`. */
  ux_mode?: UxMode;
  /** Has to be one of the authorized redirect URIs of the client ID. */
  redirect_uri?: string;
  /** Lets the visitor choose the account. */
  select_account?: boolean;
}

/** What a single request can change. */
export interface OverridableTokenClientConfig extends AccessRequest, Pick<TokenClientConfig, 'prompt'> {
  scope?: string;
}

interface AccessOptions<Response> {
  /** The [scopes](https://developers.google.com/identity/protocols/oauth2/scopes) in addition to `openid profile email`. */
  scope?: string;
  /** Asks only for `scope`, without `openid profile email`. */
  overrideScope?: boolean;
  onSuccess?: (response: Omit<Response, keyof OAuthError>) => void;
  /** Runs when Google answers with an error, for example because the visitor has refused. */
  onError?: (error: OAuthError) => void;
  /** Runs when there is no answer, for example because the visitor has closed the window. */
  onNonOAuthError?: (error: NonOAuthError) => void;
}

export interface UseGoogleLoginOptionsImplicitFlow extends TokenClientConfig, AccessOptions<TokenResponse> {
  /** `implicit` gives the browser an access token, `auth-code` gives a code for your server. Default: `implicit`. */
  flow?: 'implicit';
}

export interface UseGoogleLoginOptionsAuthCodeFlow extends CodeClientConfig, AccessOptions<CodeResponse> {
  flow: 'auth-code';
}

export type UseGoogleLoginOptions = UseGoogleLoginOptionsImplicitFlow | UseGoogleLoginOptionsAuthCodeFlow;
