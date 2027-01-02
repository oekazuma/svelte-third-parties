import { expect, test } from './fixtures';

test('the server lets in only who has passed', async ({ page }) => {
  await page.goto('/captchaServer');
  const send = page.getByRole('button', { name: 'Send' });
  const answers = page.locator('output');

  await send.click();
  await expect(answers).toHaveText('invalid-token | invalid-token | invalid-token | invalid-token');
  await page.getByLabel('Token').fill('bad');
  await send.click();
  await expect(answers).toHaveText(
    'siteverify-rejected | siteverify-rejected | siteverify-rejected | siteverify-rejected'
  );
  await page.getByLabel('Token').fill('good');
  await send.click();
  await expect(answers).toHaveText('passed | passed | passed | passed');
  await page.getByLabel('Action').fill('login');
  await send.click();
  await expect(answers).toHaveText('action-mismatch | passed | action-mismatch | action-mismatch');
});
