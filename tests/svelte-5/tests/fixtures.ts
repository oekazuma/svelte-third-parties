import { test as base, expect } from '@playwright/test';

/** Answers every request to another host with an empty script, so the tests never reach Google. */
export const test = base.extend<{ stubThirdParties: void }>({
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

export { expect };
