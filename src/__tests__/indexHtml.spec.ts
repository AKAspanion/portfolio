import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8');
const START = '<!-- seo:start -->';
const END = '<!-- seo:end -->';

// What the build and the blog's function replace, page by page.
const PAGE_HEAD = [
  'title',
  'meta[name="description"]',
  'link[rel="canonical"]',
  'meta[property^="og:"]',
  'meta[name^="twitter:"]',
  'script[type="application/ld+json"]',
];

const parse = (head: string) =>
  new DOMParser().parseFromString(head, 'text/html');

describe('index.html', () => {
  const start = html.indexOf(START);
  const end = html.indexOf(END);

  it('marks the page head once', () => {
    expect(html.split(START)).toHaveLength(2);
    expect(html.split(END)).toHaveLength(2);
    expect(start).toBeLessThan(end);
  });

  it.each(PAGE_HEAD)('has %s between the markers, and nowhere else', (tag) => {
    const inside = parse(html.slice(start, end));
    const outside = parse(html.slice(0, start) + html.slice(end));
    expect(inside.querySelectorAll(tag).length).toBeGreaterThan(0);
    expect(outside.querySelectorAll(tag)).toHaveLength(0);
  });
});
