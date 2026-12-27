import { expect, test } from '@playwright/test';

import { expectNoSeriousViolations, unexpected, watch } from './helpers';

// The build under test has no Firebase config, so the blog says it is away.
test('the menu leads to the blog', async ({ page }) => {
  const { errors } = await watch(page);
  await page.goto('/');
  await page.getByRole('button', { name: /menu/i }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'blog' })
    .click();

  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Blog');
  await expect(
    page.getByText("The blog isn't available right now"),
  ).toBeVisible();
  await expectNoSeriousViolations(page);
  expect(unexpected(errors)).toEqual([]);
});
