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

for (const path of ['/blog/manage', '/blog/manage/abc123']) {
  test(`${path} is kept out of search engines and has no ads`, async ({
    page,
  }) => {
    const { errors, adRequests } = await watch(page);
    await page.goto(path);

    await expect(
      page.getByText("The blog isn't available right now"),
    ).toBeVisible();
    await expect(page).toHaveTitle(/^Blog manager/);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute(
      'content',
      'noindex',
    );
    await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
    await expectNoSeriousViolations(page);
    expect(adRequests).toEqual([]);
    expect(unexpected(errors)).toEqual([]);
  });
}
