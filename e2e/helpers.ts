import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const AD_HOST = 'pagead2.googlesyndication.com';
const AD_SCRIPT = /^https:\/\/pagead2\.googlesyndication\.com\//;

/** Errors caused by the blocked AdSense request are expected. */
export const unexpected = (errors: string[]) =>
  errors.filter((e) => !e.includes(AD_HOST) && !e.includes('ERR_FAILED'));

/** Records page errors and blocks (but counts) AdSense requests. */
export async function watch(page: Page) {
  const errors: string[] = [];
  const adRequests: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route(AD_SCRIPT, (route) => {
    adRequests.push(route.request().url());
    return route.abort();
  });
  return { errors, adRequests };
}

export const adsConfigured = (page: Page) =>
  page
    .locator('meta[name="google-adsense-account"]')
    .count()
    .then((n) => n > 0);

export async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) =>
    ['serious', 'critical'].includes(v.impact ?? ''),
  );
  expect(serious.map((v) => `${v.id}: ${v.nodes.length} nodes`)).toEqual([]);
}
