import { test as base, expect, type Page } from '@playwright/test';

export const test = base.extend<{ stubThirdParties: void }>({
  // A click before hydration does nothing, so `goto` waits for it.
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (...args) => {
      const response = await goto(...args);
      await page.locator('body[data-hydrated]').waitFor({ state: 'attached' });
      return response;
    };
    await use(page);
  },
  /** Answers every request to another host with an empty script, so the tests never reach Google. */
  stubThirdParties: [
    async ({ page }, use) => {
      await page.route(
        (url) => url.hostname !== 'localhost',
        (route) => route.fulfill({ contentType: 'text/javascript', body: '' })
      );
      await use();
    },
    { auto: true }
  ]
});

/** Reads a data layer. Plain objects, which GTM uses, have no `values`. */
export const readCommands = (page: Page, name = 'dataLayer') =>
  page.evaluate((name) => {
    const layer = (window as unknown as Record<string, object[] | undefined>)[name] ?? [];
    return layer.map((entry) => ({
      type: Object.prototype.toString.call(entry),
      values: Array.from(entry as ArrayLike<unknown>)
    }));
  }, name);

/** An error in the console. In Firefox its text has no message. */
export const consoleError = (page: Page, message: string | RegExp) =>
  page.waitForEvent('console', async (entry) => {
    if (entry.type() !== 'error') return false;
    const text = (await entry.args()[0]?.evaluate((error: Error) => error.message)) ?? '';
    return typeof message === 'string' ? text === message : message.test(text);
  });

export { expect };
