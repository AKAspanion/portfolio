// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createMemoryHistory } from 'vue-router';

import { createPortfolio } from '@/app';

// The build renders pages in Node, where there is no window or localStorage.
describe('createPortfolio', () => {
  it('builds a new app, router and store each time, without a browser', () => {
    expect(typeof window).toBe('undefined');
    const first = createPortfolio(createMemoryHistory());
    const second = createPortfolio(createMemoryHistory());

    expect(first.app).toBeDefined();
    expect(second.app).not.toBe(first.app);
    expect(second.router).not.toBe(first.router);
    expect(second.pinia).not.toBe(first.pinia);
  });
});
