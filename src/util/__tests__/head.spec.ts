import { beforeEach, describe, expect, it } from 'vitest';

import { setHead } from '@/util/head';
import { notFoundHead, type HeadMeta } from '@/util/seo';

const meta: HeadMeta = {
  title: 'Flashcards',
  description: 'A study app.',
  canonical: 'https://spanion.in/projects/flashcards',
  robots: null,
  tags: [
    { attr: 'property', key: 'og:type', content: 'article' },
    { attr: 'name', key: 'twitter:card', content: 'summary_large_image' },
  ],
  jsonLd: [{ '@type': 'Article' }],
};

const attr = (selector: string, name = 'content') =>
  [...document.head.querySelectorAll(selector)].map((el) =>
    el.getAttribute(name),
  );
const canonical = () => attr('link[rel="canonical"]', 'href');
const jsonLd = () =>
  [...document.head.querySelectorAll('script[type="application/ld+json"]')].map(
    (el) => JSON.parse(el.textContent) as unknown,
  );

describe('setHead', () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <title>Home</title>
      <meta name="viewport" content="width=device-width" />
      <meta name="description" content="Portfolio." />
      <link rel="canonical" href="https://spanion.in/" />
      <meta property="og:type" content="website" />
      <meta property="og:url" content="https://spanion.in/" />
      <script type="application/ld+json">{"@type":"Person"}</script>
    `;
  });

  function expectOriginal() {
    expect(document.title).toBe('Home');
    expect(attr('meta[name="description"]')).toEqual(['Portfolio.']);
    expect(canonical()).toEqual(['https://spanion.in/']);
    expect(attr('meta[property="og:type"]')).toEqual(['website']);
    expect(attr('meta[property="og:url"]')).toEqual(['https://spanion.in/']);
    expect(attr('meta[name="twitter:card"]')).toEqual([]);
    expect(attr('meta[name="robots"]')).toEqual([]);
    expect(attr('meta[name="viewport"]')).toEqual(['width=device-width']);
    expect(jsonLd()).toEqual([{ '@type': 'Person' }]);
  }

  it('applies the page and then puts the old head back', () => {
    const restore = setHead(meta);
    expect(document.title).toBe('Flashcards');
    expect(attr('meta[name="description"]')).toEqual(['A study app.']);
    expect(canonical()).toEqual(['https://spanion.in/projects/flashcards']);
    expect(attr('meta[property="og:type"]')).toEqual(['article']);
    expect(attr('meta[name="twitter:card"]')).toEqual(['summary_large_image']);
    // The previous page's own tags don't stay on this one.
    expect(attr('meta[property="og:url"]')).toEqual([]);
    expect(attr('meta[name="viewport"]')).toEqual(['width=device-width']);
    expect(jsonLd()).toEqual([{ '@type': 'Article' }]);

    restore();
    expectOriginal();
  });

  it('marks a missing page noindex, without a canonical link', () => {
    const restore = setHead(notFoundHead());
    expect(attr('meta[name="robots"]')).toEqual(['noindex']);
    expect(canonical()).toEqual([]);

    restore();
    expectOriginal();
  });

  it('adds what the page lacked and takes it away again', () => {
    document.head.innerHTML = '';
    document.title = '';
    const restore = setHead(meta);
    expect(canonical()).toEqual(['https://spanion.in/projects/flashcards']);

    restore();
    expect(document.head.querySelectorAll('meta, link, script')).toHaveLength(
      0,
    );
    expect(document.title).toBe('');
  });
});
