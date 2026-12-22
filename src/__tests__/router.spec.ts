import { describe, expect, it } from 'vitest';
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

  it.each([
    '/privacy/extra',
    '/does/not/exist',
    '/projects/anything-else',
    '/projects/constructor',
  ])('sends %s to the 404 page', async (path) => {
    expect((await visit(path)).name).toBe('not-found');
  });
});
