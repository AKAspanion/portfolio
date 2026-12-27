// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { FEED_LIMIT, rssXml } from '../feed';
import { hostilePost, makePost } from './fixtures';

describe('rssXml', () => {
  it('describes the channel', () => {
    const xml = rssXml([]);
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss /);
    expect(xml).toContain('<title>Ankit Kumar Pandit — Blog</title>');
    expect(xml).toContain('<link>https://spanion.in/blog</link>');
    expect(xml).toMatch(
      /<atom:link href="https:\/\/spanion\.in\/blog\/rss\.xml" rel="self" type="application\/rss\+xml"\s*\/>/,
    );
    expect(xml).toContain('xmlns:atom="http://www.w3.org/2005/Atom"');
  });

  it('describes each post', () => {
    const xml = rssXml([makePost()]);
    for (const part of [
      '<title>Goa trip</title>',
      '<link>https://spanion.in/blog/goa-trip</link>',
      '<guid isPermaLink="true">https://spanion.in/blog/goa-trip</guid>',
      '<pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate>',
      '<description>Three days by the sea.</description>',
      '<category>travel</category>',
      '<category>goa</category>',
    ]) {
      expect(xml).toContain(part);
    }
  });

  it('holds at most 20 posts, in the order given', () => {
    const posts = Array.from({ length: 25 }, (_, i) =>
      makePost({ slug: `post-${i}` }),
    );
    const slugs = [...rssXml(posts).matchAll(/<guid.*\/blog\/(.*?)<\/guid>/g)];
    expect(slugs.map((match) => match[1])).toEqual(
      posts.slice(0, FEED_LIMIT).map((post) => post.slug),
    );
    expect(slugs).toHaveLength(20);
  });

  it('escapes a hostile post', () => {
    const xml = rssXml([hostilePost()]);
    expect(xml).not.toContain('<script');
    expect(xml).not.toContain('<img');
    expect(xml).toContain(
      '<description>&quot;&gt;&lt;img src=x onerror=alert(1)&gt;</description>',
    );
  });

  it('drops characters XML does not allow', () => {
    const xml = rssXml([makePost({ title: 'a\u0000b\u0008c\ud800d 🏖' })]);
    expect(xml).toContain('<title>abcd 🏖</title>');
  });
});
