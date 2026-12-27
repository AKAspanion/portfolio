import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { Post } from '@/posts';
import { readEmbeddedPost, setHead } from '@/util/head';
import {
  FEED_TITLE,
  FEED_URL,
  jsonForScript,
  notFoundHead,
  toEmbedded,
  type HeadMeta,
} from '@/util/seo';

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

describe('setHead with a feed', () => {
  const feed = () =>
    [
      ...document.head.querySelectorAll(
        'link[rel="alternate"][type="application/rss+xml"]',
      ),
    ].map((el) => [el.getAttribute('href'), el.getAttribute('title')]);

  beforeEach(() => {
    document.head.innerHTML = `
      <link rel="alternate" type="application/rss+xml" href="https://old.example/rss" title="Old" />
      <link rel="alternate" hreflang="hi" href="https://spanion.in/hi" />
    `;
  });

  it('links the feed, and puts the old links back', () => {
    const restore = setHead({ ...meta, feed: FEED_URL });
    expect(feed()).toEqual([[FEED_URL, FEED_TITLE]]);
    expect(attr('link[hreflang]', 'href')).toEqual(['https://spanion.in/hi']);

    restore();
    expect(feed()).toEqual([['https://old.example/rss', 'Old']]);
    expect(attr('link[hreflang]', 'href')).toEqual(['https://spanion.in/hi']);
  });

  it('links no feed on a page without one', () => {
    const restore = setHead(meta);
    expect(feed()).toEqual([]);
    restore();
  });
});

describe('readEmbeddedPost', () => {
  const post: Post = {
    id: 'p1',
    title: 'Goa </script>',
    slug: 'goa-trip',
    excerpt: 'Sea.',
    seoTitle: '',
    seoDescription: '',
    cover: null,
    tags: ['travel'],
    lang: 'en',
    content: { type: 'doc', content: [] },
    status: 'published',
    readingMinutes: 2,
    createdAt: new Date('2026-11-01T00:00:00.000Z'),
    updatedAt: new Date('2026-11-02T00:00:00.000Z'),
    publishedAt: new Date('2026-11-01T00:00:00.000Z'),
  };
  const element = () => document.getElementById('post-data');

  function embed(text: string) {
    document.body.innerHTML = '<script id="post-data" type="application/json">';
    const script = element();
    if (script) script.textContent = text;
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('reads the post for its slug, once', () => {
    embed(jsonForScript(toEmbedded(post)));
    expect(readEmbeddedPost('goa-trip')).toEqual(post);
    expect(element()).toBeNull();
    expect(readEmbeddedPost('goa-trip')).toBeNull();
  });

  it.each([
    ['another slug', jsonForScript(toEmbedded(post))],
    ['malformed JSON', '{"slug":'],
    ['another shape', '{"slug":"other"}'],
    ['null', 'null'],
  ])('gives nothing for %s, and removes the script', (_, text) => {
    embed(text);
    expect(readEmbeddedPost('other')).toBeNull();
    expect(element()).toBeNull();
  });

  it('gives nothing without the script', () => {
    document.body.innerHTML = '<div id="post-data">{}</div>';
    expect(readEmbeddedPost('goa-trip')).toBeNull();
    expect(element()).not.toBeNull();
  });
});
