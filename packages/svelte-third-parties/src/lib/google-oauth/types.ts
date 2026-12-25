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
