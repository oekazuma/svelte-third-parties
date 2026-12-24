import { requestSingle } from '../load-script.js';

/** The part of `window.turnstile` that the component uses. Most functions throw for a widget that is gone. */
export interface TurnstileApi {
  /** Throws when it does not accept a parameter. */
  render(container: HTMLElement, parameters: Record<string, unknown>): string | undefined;
  /** Does nothing for a widget that has already been executed, until `reset`. */
  execute(id: string): void;
  getResponse(id: string): string | undefined;
  isExpired(id: string): boolean;
  reset(id: string): void;
  remove(id: string): void;
}

const scope = globalThis as unknown as { turnstile?: TurnstileApi };

const url = new URL('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');

/** Cloudflare allows one script per page. */
export async function loadTurnstile(nonce?: string): Promise<TurnstileApi> {
  try {
    await requestSingle('script[src*="/turnstile/v0/"]', () => !!scope.turnstile, url, { nonce });
  } catch {
    throw new Error('script-error');
  }
  return scope.turnstile!;
}
