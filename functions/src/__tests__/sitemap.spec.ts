// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { projectPages } from '@/projects';

import { sitemapXml, STATIC_PAGES } from '../sitemap';

describe('sitemapXml', () => {
  const posts = [
    { slug: 'goa-trip', updatedAt: new Date('2026-12-24T23:59:00.000Z') },
  ];
  const xml = sitemapXml(posts);
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

  it('lists the fixed pages, the projects and the posts', () => {
    expect(STATIC_PAGES).toEqual([
      'https://spanion.in/',
      'https://spanion.in/privacy',
      'https://spanion.in/blog',
    ]);
    expect(projectPages).not.toHaveLength(0);
    expect(locs).toEqual([
      ...STATIC_PAGES,
      ...projectPages.map(({ slug }) => `https://spanion.in/projects/${slug}`),
      'https://spanion.in/blog/goa-trip',
    ]);
  });

  it('dates the projects and the posts', () => {
    for (const { slug, updated } of projectPages) {
      expect(xml).toContain(
        `<loc>https://spanion.in/projects/${slug}</loc>\n    <lastmod>${updated}</lastmod>`,
      );
    }
    expect(xml).toContain(
      '<loc>https://spanion.in/blog/goa-trip</loc>\n    <lastmod>2026-12-24</lastmod>',
    );
    expect(xml.match(/<lastmod>/g)).toHaveLength(
      projectPages.length + posts.length,
    );
  });

  it('is an XML sitemap', () => {
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset /);
    expect(xml).toContain('http://www.sitemaps.org/schemas/sitemap/0.9');
  });
});
