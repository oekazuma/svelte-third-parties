export interface EmbeddedPage {
  mount: (box: HTMLElement) => void;
  unmount: () => void;
}

export interface EmbeddedProvider {
  readonly page: EmbeddedPage | null;
  fail: (reason: unknown) => void;
}

export const EMBEDDED = Symbol('stripe-embedded-checkout');

let former: Promise<unknown> = Promise.resolve();

/** Shows a page when the former one is gone, because Stripe allows one at a time, whatever the account. */
export function takeTurn(show: () => Promise<void>): Promise<void> {
  const turn = former.then(show);
  former = turn.catch(() => {});
  return turn;
}
