import { requestSingle } from '../load-script.js';
import type { CredentialResponse, SignInHandlers } from './types.js';

/** The part of `google.accounts.id` that the components use. */
export interface AccountsId {
  initialize(config: Record<string, unknown>): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
  prompt(listener?: SignInHandlers['promptMomentNotification']): void;
  cancel(): void;
  disableAutoSelect(): void;
}

export interface ScriptOptions {
  nonce?: string;
  locale?: string;
}

/** A button, or One Tap, which has no `draw`. */
export interface Part extends SignInHandlers {
  /** For `initialize`. */
  options: Record<string, unknown>;
  /** Google gets `use` as a listener for clicks. */
  draw?: (id: AccountsId, use: () => void) => void;
  /** Keeps One Tap back. Its settings already count for the buttons. */
  waiting?: boolean;
}

// `window.google` alone is not enough, because Google Maps has it as well
const accountsId = () => (window as { google?: { accounts?: { id?: AccountsId } } }).google?.accounts?.id;

// Google allows one `initialize` per page, for the button and One Tap together. It works several times, but only the
// last one can close its One Tap. A button keeps the one it was drawn with.
const parts = new Set<Part>();
const undrawn = new Set<Part>();
let applied: { text: string; config: Record<string, unknown> } | undefined;
let prompted: Part | undefined;
/** The button that the visitor has used. The answer of Google does not say which one it was. */
let used: Part | undefined;
let scheduled = false;
let loggedOut = false;

let script: ScriptOptions = {};

/** For `googleLogout`, which has no provider. */
export const setScriptOptions = (options: ScriptOptions) => (script = options);

export async function loadGoogle({ nonce, locale }: ScriptOptions): Promise<void> {
  const url = new URL('https://accounts.google.com/gsi/client');
  if (locale) url.searchParams.set('hl', locale);
  await requestSingle(`script[src^="${url.origin}${url.pathname}"]`, () => !!accountsId(), url, { nonce });
  schedule();
}

// A button can carry the settings that change only One Tap, and One Tap those that change only the buttons. That saves
// an `initialize`. All others, such as `login_uri`, count only for the part that has them.
const ONLY_ONE_TAP = [
  'auto_select',
  'cancel_on_tap_outside',
  'prompt_parent_id',
  'color_scheme',
  'state_cookie_domain',
  'itp_support',
  'use_fedcm_for_prompt',
  'intermediate_iframe_close_callback',
  'native_callback'
];
const ONLY_BUTTONS = ['use_fedcm_for_button', 'button_auto_select'];

function initialize(id: AccountsId, part: Part) {
  const config: Record<string, unknown> = {};
  const shared = part.draw ? ONLY_ONE_TAP : ONLY_BUTTONS;
  for (const other of [...parts, part]) {
    for (const [name, value] of Object.entries(other.options)) {
      if (value !== undefined && (other === part || shared.includes(name))) config[name] = value;
    }
  }
  const text = JSON.stringify(Object.entries(config).sort(([a], [b]) => (a < b ? -1 : 1)));
  const same = Object.entries(config).every(([name, value]) => {
    return typeof value !== 'function' || value === applied?.config[name];
  });
  if (text === applied?.text && same) return;

  close(id);
  applied = { text, config };
  id.initialize({ ...config, callback: answer });
}

function answer({ credential, select_by, state }: CredentialResponse) {
  const oneTap = /^(auto|user|itp|fedcm(_auto)?$)/.test(select_by ?? '');
  const part = oneTap ? prompted : (used ?? prompted);
  if (!credential) return part?.onError?.();
  part?.onSuccess({
    credential,
    // The answer has none when it comes through FedCM of Chrome
    clientId: part.options.client_id as string,
    select_by,
    ...(state && { state })
  });
}

function close(id: AccountsId) {
  if (!prompted) return;
  prompted = undefined;
  id.cancel();
}

function run() {
  scheduled = false;
  const id = accountsId();
  if (!id) return;

  for (const part of undrawn) {
    undrawn.delete(part);
    initialize(id, part);
    part.draw!(id, () => (used = part));
  }

  // After the buttons, so that the last `initialize` is that of One Tap
  const oneTap = [...parts].filter((part) => !part.draw).at(-1);
  if (prompted !== oneTap) close(id);
  if (oneTap && !prompted) initialize(id, oneTap);

  // After `initialize`, which knows the domain of the cookie, and before One Tap, which could sign the visitor in again
  if (loggedOut) id.disableAutoSelect();
  loggedOut = false;

  if (oneTap && !oneTap.waiting && !prompted) {
    prompted = oneTap;
    id.prompt(oneTap.promptMomentNotification);
  }
}

// Later, because the components of a page appear one by one
function schedule() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(run);
}

/** Shows the part as soon as Google has loaded. Returns a function that takes it away. */
export function show(part: Part): () => void {
  parts.add(part);
  if (part.draw) undrawn.add(part);
  schedule();
  return () => {
    parts.delete(part);
    undrawn.delete(part);
    schedule();
  };
}

/**
 * Stops the automatic sign-in, so that it does not undo the logout. When Google has not loaded yet, wait for the
 * promise before you leave the page.
 */
export async function googleLogout(): Promise<void> {
  // Google only sets a cookie, which Chrome does not read when it signs the visitor in itself. `credentials` is missing
  // on pages without HTTPS.
  const browser = navigator.credentials?.preventSilentAccess().catch(() => {});
  // When Google is blocked now, `run` does it as soon as a component has loaded it
  loggedOut = true;
  if (accountsId()) run();
  else await loadGoogle(script).catch(() => {});
  await browser;
}
