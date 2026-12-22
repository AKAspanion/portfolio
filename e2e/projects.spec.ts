import { readFileSync } from 'node:fs';

import { expect, test, type Locator, type Page } from '@playwright/test';

import {
  adsConfigured,
  expectNoSeriousViolations,
  unexpected,
  watch,
} from './helpers';

const PROJECTS = {
  'ui-neumorphism': 'UI Neumorphism',
  'dinos-adventure': "Dino's Adventure",
  flashcards: 'Flashcards',
  'task-manager': 'Task Manager',
  'beautiful-weather': 'Beautiful Weather',
  splitify: 'Splitify',
};

const HOME_TITLE = 'Ankit Kumar Pandit — Software Engineer';
const FLASHCARDS_TITLE = 'Flashcards — Ankit Kumar Pandit';
const ARTICLE_CHUNK = /\/assets\/flashcards-[^/]+\.js$/;

const cardNames = (
  JSON.parse(
    readFileSync(
      new URL('../src/assets/json/en/projects.json', import.meta.url),
      'utf8',
    ),
  ) as { name: string }[]
).map((card) => card.name);

const article = (page: Page) => page.locator('article');

/**
 * Visible to a reader. Playwright counts text at `opacity: 0` as visible, and
 * that is how the home page's reveal effect hides it.
 */
async function expectReadable(locator: Locator, timeout?: number) {
  await expect(locator).toBeVisible({ timeout });
  const transparent = await locator.evaluate((el) =>
    [el, ...el.querySelectorAll('*')]
      .filter((node) => node.textContent?.trim())
      .some((node) => {
        for (let at: Element | null = node; at; at = at.parentElement) {
          if (getComputedStyle(at).opacity === '0') return true;
        }
        return false;
      }),
  );
  expect(transparent).toBe(false);
}

/** Follows the home page's card to the Flashcards page. */
async function openFlashcardsCard(page: Page) {
  const card = page
    .locator('.work-grid__item')
    .filter({ hasText: 'FLASH CARDS' });
  // The link appears over the picture when the card is pointed at.
  await card.hover();
  await card.locator('a[href="/projects/flashcards"]').click();
}

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  test.beforeEach(async ({ page }) => {
    await watch(page);
  });

  async function expectArticleShown(page: Page) {
    await expectReadable(page.getByRole('heading', { level: 1 }));
    await expectReadable(article(page).locator('p').last());
    // Styled: the page's stylesheet holds the column to its reading width.
    const column = page.locator('.project-column');
    await expect(column).toHaveCSS('max-width', '760px');
    const box = await column.boundingBox();
    expect(box?.width).toBeLessThanOrEqual(760);
  }

  test('a project page shows its article at the reading width', async ({
    page,
  }) => {
    await page.goto('/projects/flashcards');
    await expectArticleShown(page);
  });

  test('a home card leads to the project page', async ({ page }) => {
    await page.goto('/');
    await openFlashcardsCard(page);

    await expect(page).toHaveURL(/\/projects\/flashcards$/);
    await expect(page).toHaveTitle(FLASHCARDS_TITLE);
    await expectArticleShown(page);
  });

  test('the home page shows the about section and every project', async ({
    page,
  }) => {
    await page.goto('/');

    await expectReadable(page.locator('#about h2'));
    await expectReadable(page.locator('#about p').first());
    await expectReadable(page.locator('#about p').last());

    expect(cardNames).toHaveLength(14);
    const headings = page.locator('#projects h3');
    await expect(headings).toHaveText(cardNames);
    for (const heading of await headings.all()) {
      await expectReadable(heading);
    }
  });
});

/** What a page's HTML says of itself before any script runs. */
async function servedPage(page: Page, path: string) {
  const response = await page.request.get(path);
  expect(response.ok(), path).toBe(true);
  return page.evaluate(
    (html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const text = doc.querySelector('article')?.textContent ?? '';
      return {
        title: doc.title,
        canonical: [...doc.querySelectorAll('link[rel="canonical"]')].map(
          (link) => link.getAttribute('href'),
        ),
        h1: [...doc.querySelectorAll('h1')].map(
          (h1) => h1.textContent?.trim() ?? '',
        ),
        words: text.split(/\s+/).filter(Boolean).length,
      };
    },
    await response.text(),
  );
}

test('each public page is served with its own title, link and heading', async ({
  page,
}) => {
  await watch(page);

  const home = await servedPage(page, '/');
  expect(home.title).toBe(HOME_TITLE);
  expect(home.canonical).toEqual(['https://spanion.in/']);
  expect(home.h1).toHaveLength(1);

  const privacy = await servedPage(page, '/privacy');
  expect(privacy.title).toBe('Privacy policy — Ankit Kumar Pandit');
  expect(privacy.canonical).toEqual(['https://spanion.in/privacy']);
  expect(privacy.h1).toEqual(['Privacy policy']);

  for (const [slug, name] of Object.entries(PROJECTS)) {
    const project = await servedPage(page, `/projects/${slug}`);
    expect(project.title, slug).toBe(`${name} — Ankit Kumar Pandit`);
    expect(project.canonical, slug).toEqual([
      `https://spanion.in/projects/${slug}`,
    ]);
    expect(project.h1, slug).toEqual([name]);
    expect(project.words, slug).toBeGreaterThanOrEqual(500);
  }
});

test('a home card opens its project in the same tab, and Back returns', async ({
  page,
}) => {
  const { errors } = await watch(page);
  await page.goto('/');
  await expect(page).toHaveTitle(HOME_TITLE);
  // The card links ignore the pointer until the intro is over.
  await expect(page.locator('.v-application')).not.toHaveClass(
    /disable-cursor/,
  );

  await openFlashcardsCard(page);
  await expect(page).toHaveURL(/\/projects\/flashcards$/);
  await expect(page).toHaveTitle(FLASHCARDS_TITLE);
  await expect(article(page).locator('p').last()).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page).toHaveTitle(HOME_TITLE);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://spanion.in/',
  );
  expect(unexpected(errors)).toEqual([]);
});

test('a project page asks for ads once, and not again on the next one', async ({
  page,
}) => {
  const { adRequests } = await watch(page);
  await page.goto('/projects/flashcards');
  test.skip(!(await adsConfigured(page)), 'build has no VITE_ADSENSE_CLIENT');

  await expect(article(page).locator('p').last()).toBeVisible();
  await expect.poll(() => adRequests.length, { timeout: 5_000 }).toBe(1);

  // Another project on the same visit doesn't ask again.
  await page.getByRole('link', { name: 'Splitify' }).click();
  await expect(page).toHaveTitle('Splitify — Ankit Kumar Pandit');
  await expect(article(page).locator('p').last()).toBeVisible();
  await page.waitForTimeout(1_000);
  expect(adRequests).toHaveLength(1);
});

test('a project page whose article fails to load asks for no ads', async ({
  page,
}) => {
  const { adRequests } = await watch(page);
  await page.route(ARTICLE_CHUNK, (route) => route.abort());
  await page.goto('/projects/flashcards');

  await expect(page.getByRole('alert')).toContainText("This page didn't load.");
  await page.waitForTimeout(2_000);
  expect(adRequests).toHaveLength(0);
});

test('a project page asks for no ads before its article shows', async ({
  page,
}) => {
  const { adRequests } = await watch(page);
  // A direct load doesn't start the app until the article is in, so this
  // starts on a page with no article and no ads, and moves to another.
  await page.route(/\/assets\/splitify-[^/]+\.js$/, (route) => route.abort());
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(ARTICLE_CHUNK, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/projects/splitify');
  test.skip(!(await adsConfigured(page)), 'build has no VITE_ADSENSE_CLIENT');
  await expect(page.getByRole('alert')).toBeVisible();

  await page.getByRole('link', { name: 'Flashcards', exact: true }).click();
  await expect(page).toHaveTitle(FLASHCARDS_TITLE);
  // Long enough for the page to have slid in without its article.
  await page.waitForTimeout(2_000);
  expect(adRequests).toHaveLength(0);

  release();
  await expect(article(page).locator('p').last()).toBeVisible();
  await expect.poll(() => adRequests.length, { timeout: 5_000 }).toBe(1);
  await page.waitForTimeout(1_000);
  expect(adRequests).toHaveLength(1);
});

test('an unknown project is a noindex 404 without a canonical link or ads', async ({
  page,
}) => {
  const { adRequests } = await watch(page);
  await page.goto('/projects/nope');

  await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await page.waitForTimeout(2_000);
  expect(adRequests).toHaveLength(0);
});

for (const slug of Object.keys(PROJECTS)) {
  test(`the ${slug} page has no serious accessibility violations`, async ({
    page,
  }) => {
    await watch(page);
    await page.goto(`/projects/${slug}`);
    await expect(article(page).locator('p').last()).toBeVisible();
    await expectNoSeriousViolations(page);
  });
}

test.describe("when the app's script fails", () => {
  const APP_SCRIPTS = /\/assets\/[^/]+\.js$/;

  async function expectTextShown(page: Page) {
    await expectReadable(page.getByRole('heading', { level: 1 }), 5_000);
    await expectReadable(page.locator('#about p').last(), 5_000);
    await expectReadable(page.locator('#projects h3').last(), 5_000);
  }

  test("the home page's text shows when the script is blocked", async ({
    page,
  }) => {
    await watch(page);
    await page.route(APP_SCRIPTS, (route) => route.abort());
    await page.goto('/', { waitUntil: 'commit' });
    await expectTextShown(page);
  });

  test("the home page's text shows when the script never arrives", async ({
    page,
  }) => {
    await watch(page);
    // Left unanswered, as on a connection that has stalled.
    await page.route(APP_SCRIPTS, () => {});
    await page.goto('/', { waitUntil: 'commit' });
    await expectTextShown(page);
  });
});
