// @vitest-environment node
import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';

import { renderPost } from '@/util/renderPost';
import {
  DEFAULT_IMAGE,
  fromEmbedded,
  listJsonLd,
  postHead,
  postJsonLd,
} from '@/util/seo';

import { fallbackPage, listPage, notFoundPage, postPage } from '../pages';
import { hostilePost, makePost, SHELL } from './fixtures';

/** The page as a browser reads it. */
function read(html: string) {
  const { document } = new Window();
  document.write(html);
  const all = (selector: string) => [...document.querySelectorAll(selector)];
  return {
    document,
    all,
    text: (selector: string) =>
      document.querySelector(selector)?.textContent ?? null,
    meta: (key: string) =>
      document
        .querySelector(`meta[name="${key}"], meta[property="${key}"]`)
        ?.getAttribute('content') ?? null,
    jsonLd: () =>
      all('script[type="application/ld+json"]').map((script): unknown =>
        JSON.parse(script.textContent),
      ),
  };
}

const seoBlock = (html: string) =>
  html.slice(
    html.indexOf('<!-- seo:start -->') + '<!-- seo:start -->'.length,
    html.indexOf('<!-- seo:end -->'),
  );

describe('postPage', () => {
  const post = makePost();
  const open = () => read(postPage(SHELL, post));

  it("has the post's own head in place of the shell's", () => {
    const page = open();
    expect(page.text('title')).toBe('Goa trip — Ankit Kumar Pandit');
    expect(page.meta('description')).toBe('Three days by the sea.');
    expect(page.meta('robots')).toBeNull();
    for (const { key, content } of postHead(post).tags) {
      const values = page
        .all(`meta[name="${key}"], meta[property="${key}"]`)
        .map((tag) => tag.getAttribute('content'));
      expect(values, key).toContain(content);
    }
    const link = (rel: string) =>
      page.document.querySelector(`link[rel="${rel}"]`)?.getAttribute('href');
    expect(link('canonical')).toBe('https://spanion.in/blog/goa-trip');
    expect(link('alternate')).toBe('https://spanion.in/blog/rss.xml');
    expect(page.jsonLd()).toEqual([postJsonLd(post)]);
  });

  it('has the article inside #app, in its language', () => {
    const page = open();
    const article = page.document.querySelector('#app > article');
    expect(article?.getAttribute('lang')).toBe('en');
    expect(article?.querySelector('h1')?.textContent).toBe('Goa trip');
    expect(article?.querySelector('time')?.getAttribute('datetime')).toBe(
      '2026-12-21T10:00:00.000Z',
    );
    const cover = article?.querySelector('img');
    expect(cover?.getAttribute('src')).toBe(post.cover?.url);
    expect(cover?.getAttribute('alt')).toBe('A beach');
    expect(cover?.getAttribute('width')).toBe('1200');
    expect(cover?.getAttribute('height')).toBe('800');
    expect(postPage(SHELL, post)).toContain(renderPost(post.content));
  });

  it('holds the post for the browser, outside #app', () => {
    const page = open();
    expect(page.document.querySelector('#app #post-data')).toBeNull();
    const data = page.text('#post-data');
    expect(fromEmbedded(JSON.parse(data ?? 'null'))).toEqual(post);
  });

  it('escapes a hostile post everywhere', () => {
    const hostile = hostilePost();
    const html = postPage(SHELL, hostile);
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x');

    const parsed = read(html);
    expect(parsed.text('h1')).toBe(hostile.title);
    expect(parsed.all('script')).toHaveLength(3);
    expect(parsed.all('img')).toHaveLength(1);
    expect(parsed.jsonLd()).toEqual([postJsonLd(hostile)]);
    const data = parsed.text('#post-data') ?? '';
    expect(data).toContain('\\u003c/script\\u003e');
    expect(data).not.toContain('<');
    expect(fromEmbedded(JSON.parse(data))).toEqual(hostile);
  });

  it('leaves out a cover that is not https, and shows the logo in links', () => {
    const cover = {
      url: 'javascript:alert(1)',
      path: 'blog/p1/a.webp',
      alt: 'x',
      width: 1,
      height: 1,
    };
    const bad = read(postPage(SHELL, makePost({ cover })));
    expect(bad.meta('og:image')).toBe(DEFAULT_IMAGE.url);
    expect(JSON.stringify(bad.jsonLd())).toContain(DEFAULT_IMAGE.url);
    expect(JSON.stringify(bad.jsonLd())).not.toContain('javascript:');
    expect(bad.all('#app img')).toHaveLength(0);
  });

  it('keeps text that looks like a part of the shell as text', () => {
    const title = '<div id="app"></div><!-- seo:end -->$&';
    const parsed = read(postPage(SHELL, makePost({ title })));
    expect(parsed.text('#app h1')).toBe(title);
    expect(parsed.all('#post-data')).toHaveLength(1);
  });
});

describe('listPage', () => {
  const posts = [makePost(), makePost({ title: 'Two', slug: 'two' })];

  it("has the list's head and names the posts", () => {
    const page = read(listPage(SHELL, posts));
    expect(page.text('title')).toBe('Blog — Ankit Kumar Pandit');
    expect(page.meta('robots')).toBeNull();
    expect(page.jsonLd()).toEqual([listJsonLd(posts)]);
  });

  it('keeps a tag filter out of search results', () => {
    for (const tag of ['travel', '']) {
      const page = read(listPage(SHELL, posts, tag));
      expect(page.meta('robots')).toBe('noindex, follow');
      expect(
        page.document
          .querySelector('link[rel="canonical"]')
          ?.getAttribute('href'),
      ).toBe('https://spanion.in/blog');
    }
  });
});

it('notFoundPage is noindex and has no canonical address', () => {
  const page = read(notFoundPage(SHELL));
  expect(page.text('title')).toBe('Page not found — Ankit Kumar Pandit');
  expect(page.meta('robots')).toBe('noindex');
  expect(page.document.querySelector('link[rel="canonical"]')).toBeNull();
});

it('fallbackPage is the shell with nothing between its markers', () => {
  const html = fallbackPage(SHELL);
  expect(html).toContain('<div id="app"></div>');
  expect(html).toContain('<!-- seo:end -->');
  expect(seoBlock(html).trim()).toBe('');
});
