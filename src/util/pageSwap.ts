// Says when the page a navigation asked for is in the document, so that it can
// be scrolled. App.vue's transition takes the old page out before the new one
// goes in, and a page may still be fetching part of itself.

interface Waiter {
  whole: boolean;
  resolve: () => void;
}

// Nothing is in place until the app has mounted.
let inPlace = false;
let holds = 0;
let waiters: Waiter[] = [];

function release() {
  waiters = waiters.filter(({ whole, resolve }) => {
    if (!inPlace || (whole && holds > 0)) return true;
    resolve();
    return false;
  });
}

let restoring = false;

export function setRestoringScroll(value: boolean): void {
  restoring = value;
}

/** True when the latest navigation returns the reader to where they were. */
export const restoringScroll = (): boolean => restoring;

export function pageLeaving(): void {
  inPlace = false;
}

export function pageShown(): void {
  inPlace = true;
  release();
}

/**
 * Says that the page isn't at its full height yet. Call the returned function
 * once it is; calling it again does nothing.
 */
export function holdPage(): () => void {
  let held = true;
  holds++;
  return () => {
    if (!held) return;
    held = false;
    holds--;
    release();
  };
}

/** Resolves once the page is in place; with `whole`, at its full height too. */
export function whenPageShown({ whole = false } = {}): Promise<void> {
  return new Promise((resolve) => {
    waiters.push({ whole, resolve });
    release();
  });
}
