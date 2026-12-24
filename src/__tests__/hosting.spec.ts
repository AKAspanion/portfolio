import { describe, expect, it } from 'vitest';

import { legacyPaths } from '@/router';

import firebase from '../../firebase.json';

// Vite's servers can't show what Hosting does, so this reads its settings.
const hosting: {
  cleanUrls?: boolean;
  trailingSlash?: boolean;
  redirects?: { source: string; destination: string; type: number }[];
  rewrites?: { source: string }[];
} = firebase.hosting;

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
});
