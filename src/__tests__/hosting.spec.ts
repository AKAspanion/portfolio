import { describe, expect, it } from 'vitest';

import { legacyPaths } from '@/router';

import firebase from '../../firebase.json';

// Vite's servers can't show what Hosting does, so this reads its settings.
const hosting: {
  cleanUrls?: boolean;
  trailingSlash?: boolean;
  redirects?: { source: string; destination: string; type: number }[];
  rewrites?: { source: string }[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
} = firebase.hosting;

const SEO = { functionId: 'seo', region: 'asia-south1' };

describe('firebase.json', () => {
  it('redirects every old address for good, as the router does', () => {
    expect(hosting.redirects).toEqual(
      Object.entries(legacyPaths).map(([source, destination]) => ({
        source,
        destination,
        type: 301,
      })),
    );
  });

  it('serves pages at clean addresses without a trailing slash', () => {
    expect(hosting.cleanUrls).toBe(true);
    expect(hosting.trailingSlash).toBe(false);
  });

  it('leaves unknown addresses to the 404 page', () => {
    expect((hosting.rewrites ?? []).map((r) => r.source)).not.toContain('**');
  });

  it('serves the blog manager the app, and the rest of the blog the function', () => {
    expect(hosting.rewrites).toEqual([
      { source: '/blog/manage', destination: '/app.html' },
      { source: '/blog/manage/**', destination: '/app.html' },
      { source: '/blog', function: SEO },
      { source: '/blog/**', function: SEO },
      { source: '/sitemap.xml', function: SEO },
    ]);
  });

  it('leaves caching to the function on the addresses it answers', () => {
    const rules = hosting.headers.filter((rule) =>
      rule.headers.some((header) => header.value === 'no-cache'),
    );
    expect(rules.map((rule) => rule.source)).toEqual([
      '!/@(blog|sitemap.xml){,/**}',
      '/blog/manage{,/**}',
    ]);
    // The last rule to match wins, so the files' own caching comes later.
    const sources = hosting.headers.map((rule) => rule.source);
    expect(sources.indexOf('/assets/**')).toBeGreaterThan(
      sources.indexOf('!/@(blog|sitemap.xml){,/**}'),
    );
  });

  it('sends the other headers everywhere', () => {
    const everywhere = hosting.headers.find((rule) => rule.source === '**');
    expect(everywhere?.headers.map((header) => header.key)).toEqual([
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Referrer-Policy',
      'Permissions-Policy',
      'Content-Security-Policy',
    ]);
  });
});
