// Where the reader is left after moving around the site.
import { expect, test, type Locator, type Page } from '@playwright/test';

import { watch } from './helpers';

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Page controls ignore the pointer until the intro is over. */
const introOver = (page: Page) =>
  expect(page.locator('.v-application')).not.toHaveClass(/disable-cursor/);

const heading = (page: Page, name: string) =>
  page.getByRole('heading', { level: 1, name, exact: true });

const footerPrivacy = (page: Page) => page.locator('footer a[href="/privacy"]');

/** The last paragraph is there once the article is. */
const articleShown = (page: Page) =>
  expect(page.locator('article p').last()).toBeAttached();

/** Scrolls as a reader would, and says where that left them. */
async function scrollTo(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  return scrollY(page);
}

/** Long enough for a late scroll, such as to the home page's section. */
const settle = (page: Page) => page.waitForTimeout(2_500);

async function expectAt(page: Page, y: number) {
  await expect
    .poll(async () => Math.abs((await scrollY(page)) - y), { timeout: 5_000 })
    .toBeLessThanOrEqual(2);
}

/** Clicks, and says where the page was as the click landed. */
async function clickAndRead(page: Page, link: Locator) {
  await link.scrollIntoViewIfNeeded();
  // Clicking can itself scroll the page.
  await page.evaluate(() => {
    addEventListener(
      'click',
      () => (document.body.dataset.clickedAt = String(window.scrollY)),
      { capture: true, once: true },
    );
  });
  await link.click();
  return Math.round(
    Number(await page.locator('body').getAttribute('data-clicked-at')),
  );
}

/**
 * Follows the footer's link. The page being left must stay where it is while it
 * slides away, and the policy must start at its top and be no longer than it
 * is, so the reader can't scroll into emptiness.
 */
async function openPolicyFromFooter(page: Page) {
  const before = await clickAndRead(page, footerPrivacy(page));
  await expect(page).toHaveURL(/\/privacy$/);
  expect(before).toBeGreaterThan(500);
  await page.waitForTimeout(300);
  expect(await scrollY(page)).toBe(before);

  await expect(heading(page, 'Privacy policy')).toBeInViewport();
  await expectAt(page, 0);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollHeight -
          Math.max(
            window.innerHeight,
            document.querySelector('main')?.offsetHeight ?? 0,
          ),
      ),
    )
    .toBeLessThanOrEqual(1);
  return before;
}

test.beforeEach(async ({ page }) => {
  await watch(page);
});

test('the footer link on the home page opens the policy at its top', async ({
  page,
}) => {
  await page.goto('/');
  await introOver(page);
  await openPolicyFromFooter(page);
});

test('the footer link on a project page opens the policy at its top, and Back returns', async ({
  page,
}) => {
  await page.goto('/projects/flashcards');
  await introOver(page);
  await articleShown(page);

  const before = await openPolicyFromFooter(page);

  await page.goBack();
  await expect(page).toHaveURL(/\/projects\/flashcards$/);
  await expectAt(page, before);
  await expect(footerPrivacy(page)).toBeInViewport();

  await page.goForward();
  await expect(heading(page, 'Privacy policy')).toBeInViewport();
  await expectAt(page, 0);
});

test("a project page's logo opens the home page at its top", async ({
  page,
}) => {
  await page.goto('/projects/flashcards');
  await introOver(page);
  await articleShown(page);
  await footerPrivacy(page).scrollIntoViewIfNeeded();
  expect(await scrollY(page)).toBeGreaterThan(500);

  await page.locator('a.logo-container').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('#home')).toBeInViewport();
  await settle(page);
  expect(await scrollY(page)).toBe(0);
});

test('Back from a project returns to the card it was opened from', async ({
  page,
}) => {
  await page.goto('/');
  await introOver(page);
  const card = page
    .locator('.work-grid__item')
    .filter({ hasText: 'FLASH CARDS' });
  await card.hover();
  const before = await clickAndRead(
    page,
    card.locator('a[href="/projects/flashcards"]'),
  );
  await expect(heading(page, 'Flashcards')).toBeInViewport();
  await expectAt(page, 0);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(card).toBeInViewport();
  await settle(page);
  await expectAt(page, before);
});

test('a link to another project opens it at its top', async ({ page }) => {
  await page.goto('/projects/flashcards');
  await introOver(page);
  await articleShown(page);

  await page.getByRole('link', { name: 'Splitify', exact: true }).click();
  await expect(heading(page, 'Splitify')).toBeInViewport();
  await expectAt(page, 0);
});

test('Back to a section of the home page returns to where the reader was', async ({
  page,
}) => {
  await page.goto('/projects/flashcards');
  await introOver(page);
  await articleShown(page);
  await page.getByRole('link', { name: 'Back to all projects' }).click();
  await expect(page).toHaveURL(/\/#projects$/);
  await expect(page.locator('#projects h2')).toBeInViewport();
  await settle(page);

  // Further down than the section the address names.
  const before = await openPolicyFromFooter(page);

  await page.goBack();
  await expect(page).toHaveURL(/\/#projects$/);
  await expect(footerPrivacy(page)).toBeInViewport();
  await settle(page);
  await expectAt(page, before);
});

test('a reload stays where the reader was', async ({ page }) => {
  await page.goto('/projects/flashcards');
  await introOver(page);
  await articleShown(page);
  const before = await scrollTo(page, 1_200);
  expect(before).toBe(1_200);

  await page.reload();
  await introOver(page);
  await articleShown(page);
  await settle(page);
  await expectAt(page, before);
});

test('a first load of a section of the home page goes to that section', async ({
  page,
}) => {
  await page.goto('/#experience');
  await introOver(page);
  await settle(page);
  await expect(page.locator('#experience h2')).toBeInViewport();
});
