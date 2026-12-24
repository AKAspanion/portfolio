import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RouteLocationNormalized, Router } from 'vue-router';

type Swap = typeof import('@/util/pageSwap');

let swap: Swap;
let router: Router;
let start: RouteLocationNormalized;

beforeEach(async () => {
  vi.resetModules();
  swap = await import('@/util/pageSwap');
  const { createMemoryHistory, START_LOCATION } = await import('vue-router');
  const { makeRouter } = await import('@/router');
  router = makeRouter(createMemoryHistory());
  start = START_LOCATION;
});

const at = (path: string) => router.resolve(path) as RouteLocationNormalized;

type Saved = { left: number; top: number } | null;

/** Asks for the scroll position, and says what came of it so far. */
async function scroll(
  to: string,
  from: string | null,
  saved: Saved = null,
): Promise<() => unknown> {
  let result: unknown = 'waiting';
  const behavior = router.options.scrollBehavior;
  if (!behavior) throw new Error('The router has no scrollBehavior');
  void Promise.resolve(
    behavior(at(to), from === null ? start : at(from), saved),
  ).then((value) => (result = value));
  await new Promise((resolve) => setTimeout(resolve));
  return () => result;
}

const tick = () => new Promise((resolve) => setTimeout(resolve));

describe('scrollBehavior', () => {
  it('starts a new page at its top, once it is in place', async () => {
    swap.pageShown();
    swap.pageLeaving();
    const result = await scroll('/privacy', '/');
    expect(result()).toBe('waiting');
    swap.pageShown();
    await tick();
    expect(result()).toEqual({ left: 0, top: 0 });
  });

  it('starts a page reached with a section of the home page at its top', async () => {
    swap.pageShown();
    const result = await scroll('/#projects', '/projects/flashcards');
    expect(result()).toEqual({ left: 0, top: 0 });
  });

  it('leaves a move within a page alone', async () => {
    swap.pageShown();
    expect((await scroll('/#contact', '/'))()).toBe(false);
    expect((await scroll('/', '/'))()).toBe(false);
  });

  it('leaves a first load where the browser put it', async () => {
    expect((await scroll('/privacy', null))()).toBe(false);
    expect((await scroll('/#contact', null))()).toBe(false);
    expect(swap.restoringScroll()).toBe(false);
  });

  it('returns to a saved position once the whole page is there', async () => {
    const release = swap.holdPage();
    const saved = { left: 0, top: 900 };
    const result = await scroll('/projects/flashcards', '/privacy', saved);
    expect(swap.restoringScroll()).toBe(true);
    swap.pageShown();
    await tick();
    expect(result()).toBe('waiting');
    release();
    await tick();
    expect(result()).toEqual(saved);
  });

  it('forgets that it was returning on the next new page', async () => {
    swap.pageShown();
    await scroll('/', '/privacy', { left: 0, top: 10 });
    await scroll('/privacy', '/');
    expect(swap.restoringScroll()).toBe(false);
  });
});
