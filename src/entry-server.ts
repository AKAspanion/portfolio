// Renders one page to HTML in Node. build/prerender.ts builds this file and
// writes the result of each public address to its own file.
import { renderToString } from 'vue/server-renderer';
import { createMemoryHistory, type RouteLocationNormalized } from 'vue-router';

import { createPortfolio } from '@/app';
import i18n from '@/plugins/i18n';
import { findProject, loadArticle, projectPages } from '@/projects';
import {
  homeHead,
  notFoundHead,
  privacyHead,
  projectHead,
  type HeadMeta,
} from '@/util/seo';

export { headHtml } from '@/util/seo';

export interface RenderedPage {
  html: string;
  head: HeadMeta;
}

export interface PublicPage {
  path: string;
  /** The file it is written to, under the build's output folder. */
  file: string;
  /** When its content last changed, for the sitemap. */
  updated: string | null;
}

export const publicPages: PublicPage[] = [
  { path: '/', file: 'index.html', updated: null },
  { path: '/privacy', file: 'privacy.html', updated: null },
  ...projectPages.map(({ slug, updated }) => ({
    path: `/projects/${slug}`,
    file: `projects/${slug}.html`,
    updated,
  })),
];

/** The head its view sets in the browser. */
async function headFor(route: RouteLocationNormalized): Promise<HeadMeta> {
  if (route.name === 'home') return homeHead();
  if (route.name === 'privacy') {
    return privacyHead(i18n.global.t('privacy.page-title'));
  }
  if (route.name === 'project') {
    const project = findProject(String(route.params.slug));
    if (project) {
      // The page itself only says it couldn't load, so a missing article has
      // to stop the build here.
      await loadArticle(project.slug);
      return projectHead(project);
    }
  }
  return notFoundHead();
}

export async function render(path: string): Promise<RenderedPage> {
  const { app, router } = createPortfolio(createMemoryHistory());
  // Vue only logs an error thrown while rendering, and carries on.
  const errors: unknown[] = [];
  app.config.errorHandler = (error) => errors.push(error);

  await router.push(path);
  await router.isReady();
  const head = await headFor(router.currentRoute.value);
  const html = await renderToString(app);
  if (errors.length > 0) throw errors[0];

  return { html, head };
}
