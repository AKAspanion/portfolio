// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { publicPages, render } from '@/entry-server';
import { projectPages } from '@/projects';

import { sitemapXml } from '../../build/prerender';

// The build renders these pages in Node. The project pages are left to the
// build itself, which fails for one that doesn't render.
describe('render', () => {
  it('renders the home page with its text showing', async () => {
    const { html, head } = await render('/');
    for (const text of ['PROJECTS', 'GeekyAnts', 'ANKIT KUMAR']) {
      expect(html).toContain(text);
    }
    // MaskText hides its text until the browser reveals it.
    expect(html).not.toMatch(/opacity:\s*0(?![.\d])/);
    expect(head.canonical).toBe('https://spanion.in/');
    expect(html).toContain('spanion.in');
    expect(html).not.toContain('cursor-animated');
  });

  it('renders the privacy policy with its own head', async () => {
    const { html, head } = await render('/privacy');
    expect(html).toContain('Who runs this site');
    expect(head.canonical).toBe('https://spanion.in/privacy');
    expect(head.title).toBe('Privacy policy — Ankit Kumar Pandit');
  });

  it('renders the not-found page for an unknown address', async () => {
    const { html, head } = await render('/does-not-exist');
    expect(html).toContain('404');
    expect(head.robots).toBe('noindex');
  });

  // Without JavaScript they do nothing, and on a phone they cover the text.
  it('leaves out the floating controls that need JavaScript', async () => {
    const { html } = await render('/privacy');
    expect(html).not.toContain('scroll-arrow-container');
    expect(html).not.toContain('social-links-wrapper');
  });

  it('holds nothing of the page rendered before', async () => {
    await render('/privacy');
    const { html } = await render('/does-not-exist');
    expect(html).not.toContain('Who runs this site');
  });
});

describe('publicPages', () => {
  it('lists the home, privacy and project pages with their files', () => {
    expect(publicPages.map((page) => [page.path, page.file])).toEqual([
      ['/', 'index.html'],
      ['/privacy', 'privacy.html'],
      ...projectPages.map(({ slug }) => [
        `/projects/${slug}`,
        `projects/${slug}.html`,
      ]),
    ]);
  });

  it('makes a sitemap of sixteen addresses, dated for the projects', () => {
    const xml = sitemapXml(publicPages);
    expect(xml.match(/<loc>https:\/\/spanion\.in\//g)).toHaveLength(16);
    for (const { slug, updated } of projectPages) {
      expect(xml).toContain(
        `<loc>https://spanion.in/projects/${slug}</loc>\n    <lastmod>${updated}</lastmod>`,
      );
    }
  });
});
