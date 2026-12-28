import type { Post } from '@/posts';
import { projectPages } from '@/projects';
import { postUrl, SITE_URL } from '@/util/seo';

import { escapeHtml } from './escape';

/** Add a new page with a route of its own here. Project pages add themselves. */
export const STATIC_PAGES: readonly string[] = [
  `${SITE_URL}/`,
  `${SITE_URL}/privacy`,
  `${SITE_URL}/blog`,
];

export function sitemapXml(posts: Pick<Post, 'slug' | 'updatedAt'>[]): string {
  const pages: { url: string; updated?: string }[] = [
    ...STATIC_PAGES.map((url) => ({ url })),
    ...projectPages.map(({ slug, updated }) => ({
      url: `${SITE_URL}/projects/${slug}`,
      updated,
    })),
    ...posts.map(({ slug, updatedAt }) => ({
      url: postUrl(slug),
      updated: updatedAt.toISOString().slice(0, 10),
    })),
  ];
  const urls = pages.map(({ url, updated }) => {
    const lastmod = updated ? `\n    <lastmod>${updated}</lastmod>` : '';
    return `  <url>\n    <loc>${escapeHtml(url)}</loc>${lastmod}\n  </url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
