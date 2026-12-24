import { beforeEach, describe, expect, it, vi } from 'vitest';

type PageSwap = typeof import('@/util/pageSwap');

let swap: PageSwap;

beforeEach(async () => {
  vi.resetModules();
  swap = await import('@/util/pageSwap');
});

/** Whether the promise has resolved by now. */
async function settled(promise: Promise<void>) {
  let done = false;
  void promise.then(() => (done = true));
  await Promise.resolve();
  await Promise.resolve();
  return done;
}

describe('whenPageShown', () => {
  it('waits for the app to mount', async () => {
    const shown = swap.whenPageShown();
    expect(await settled(shown)).toBe(false);
    swap.pageShown();
    expect(await settled(shown)).toBe(true);
  });

  it('waits for the next page once the old one is leaving', async () => {
    swap.pageShown();
    swap.pageLeaving();
    const shown = swap.whenPageShown();
    expect(await settled(shown)).toBe(false);
    swap.pageShown();
    expect(await settled(shown)).toBe(true);
  });

  it('resolves at once when no page is leaving', async () => {
    swap.pageShown();
    expect(await settled(swap.whenPageShown())).toBe(true);
  });

  it('waits for every part of the page only when asked to', async () => {
    swap.pageShown();
    const release = swap.holdPage();
    const other = swap.holdPage();
    const whole = swap.whenPageShown({ whole: true });
    expect(await settled(swap.whenPageShown())).toBe(true);

    release();
    release();
    expect(await settled(whole)).toBe(false);
    other();
    expect(await settled(whole)).toBe(true);
  });
});
