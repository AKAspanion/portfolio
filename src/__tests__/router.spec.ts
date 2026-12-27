import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from 'vue-router';

import { adFreeRoutes, legacyPaths, makeRouter } from '@/router';
import { pageShown } from '@/util/pageSwap';

const adsLoaded = vi.hoisted(() => vi.fn(() => false));
vi.mock('@/util/ads', () => ({ adsLoaded, loadAds: vi.fn() }));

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

// jsdom has no scrolling, and says so each time it's asked to.
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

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

describe('the blog routes', () => {
  it.each([
    ['/blog', 'blog'],
    ['/blog?tag=travel', 'blog'],
    ['/blog/a-post', 'blog-post'],
    ['/blog/a/b', 'not-found'],
  ])('serves %s as %s', async (path, name) => {
    expect((await visit(path)).name).toBe(name);
  });

  it('keeps the screens without ads in adFreeRoutes', () => {
    expect(adFreeRoutes).toEqual(['not-found', 'blog-manage', 'blog-editor']);
  });
});

describe('ads on a screen that must have none', () => {
  async function arrive(name: string, loaded: boolean) {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    adsLoaded.mockReturnValue(loaded);
    const router = makeRouter(createMemoryHistory());
    // The manager's routes may not be there yet.
    for (const [route, path] of [
      ['blog-manage', '/test/manage'],
      ['blog-editor', '/test/editor/:id'],
    ] as const) {
      if (!router.hasRoute(route)) {
        router.addRoute({ path, name: route, component: {} });
      }
    }
    await router.push('/privacy');
    reload.mockClear();
    const params: Record<string, Record<string, string>> = {
      'blog-post': { slug: 'x' },
      'blog-editor': { id: 'x' },
    };
    await router.push(
      name === 'not-found'
        ? '/does/not/exist'
        : { name, params: params[name] ?? {} },
    );
    vi.unstubAllGlobals();
    return reload;
  }

  it.each(['not-found', 'blog-manage', 'blog-editor'])(
    'reloads on arriving at %s with ads loaded',
    async (name) => {
      expect(await arrive(name, true)).toHaveBeenCalledOnce();
    },
  );

  it.each(['not-found', 'blog-manage', 'blog-editor'])(
    'does not reload %s without ads',
    async (name) => {
      expect(await arrive(name, false)).not.toHaveBeenCalled();
    },
  );

  it.each(['blog', 'blog-post', 'home'])(
    'does not reload on arriving at %s',
    async (name) => {
      expect(await arrive(name, true)).not.toHaveBeenCalled();
    },
  );
});

describe('scrolling on the blog', () => {
  async function scroll(to: string, from: string) {
    pageShown();
    const router = makeRouter(createMemoryHistory());
    const behavior = router.options.scrollBehavior;
    return behavior?.(
      router.resolve(to) as never,
      router.resolve(from) as never,
      null,
    );
  }

  it.each([
    ['/blog?tag=travel', '/blog'],
    ['/blog', '/blog?tag=travel'],
    ['/blog?tag=food', '/blog?tag=travel'],
  ])('opens %s from %s at its top', async (to, from) => {
    expect(await scroll(to, from)).toEqual({ left: 0, top: 0 });
  });

  it('leaves the list where it is when its tag stays', async () => {
    expect(await scroll('/blog?tag=food', '/blog?tag=food')).toBe(false);
  });
});
