import { describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from 'vue-router';

import { legacyPaths, makeRouter } from '@/router';

const moved: [string, string][] = [
  ['/home', '/'],
  ['/about', '/'],
  ['/experience', '/'],
  ['/projects', '/'],
  ['/contact', '/'],
  ['/exp', '/'],
  ['/projects/ui-nuemorphism', '/projects/ui-neumorphism'],
  ['/projects/flash-cards', '/projects/flashcards'],
  ['/projects/lens-n-light', '/'],
  ['/projects/notes-app', '/'],
  ['/projects/feature-phone', '/'],
  ['/projects/video-chat-room', '/'],
  ['/projects/snake-game', '/'],
  ['/projects/dog-training-startup', '/'],
];

async function visit(path: string) {
  const router = makeRouter(createMemoryHistory());
  await router.push(path);
  return router.currentRoute.value;
}

describe('router', () => {
  it('knows every old address', () => {
    expect(legacyPaths).toEqual(Object.fromEntries(moved));
  });

  it.each(moved)('sends %s to %s', async (from, to) => {
    expect((await visit(from)).path).toBe(to);
  });

  it('serves the privacy policy at /privacy', async () => {
    const route = await visit('/privacy');
    expect(route.name).toBe('privacy');
    expect(route.path).toBe('/privacy');
  });

  // The visitor chooses the path, and a browser reads "//host" as another host.
  it.each([
    '//evil.example/x',
    '///evil.example',
    '/\\evil.example/x',
    '/privacy?from=1#top',
  ])('reloads %s on this site when its code is gone', async (path) => {
    const assign = vi.fn();
    vi.stubGlobal('location', { origin: 'https://spanion.in', assign });
    sessionStorage.clear();
    // The router warns of the extra slashes, which is what is under test.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const router = makeRouter(createMemoryHistory());
    router.beforeEach(() => {
      throw new Error('Failed to fetch dynamically imported module');
    });

    await expect(router.push(path)).rejects.toThrow();

    expect(assign).toHaveBeenCalledOnce();
    const target = new URL(String(assign.mock.calls[0]?.[0]), location.origin);
    expect(target.origin).toBe('https://spanion.in');
    expect(target.pathname).toContain(
      path.startsWith('/p') ? 'privacy' : 'evil',
    );
    vi.unstubAllGlobals();
    warn.mockRestore();
  });

  it.each([
    '/privacy/extra',
    '/does/not/exist',
    '/projects/anything-else',
    '/projects/constructor',
  ])('sends %s to the 404 page', async (path) => {
    expect((await visit(path)).name).toBe('not-found');
  });
});
