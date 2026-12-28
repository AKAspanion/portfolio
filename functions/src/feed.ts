import type { Post } from '@/posts';
import {
  BLOG_DESCRIPTION,
  FEED_TITLE,
  FEED_URL,
  postUrl,
  SITE_URL,
} from '@/util/seo';

import { escapeHtml } from './escape';

export const FEED_LIMIT = 20;

/** Escaped text, without the characters XML allows in no form. */
const xmlText = (value: string) =>
  escapeHtml(
    value.replace(
      /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,
      '',
    ),
  );

function itemXml(post: Post): string {
  const url = xmlText(postUrl(post.slug));
  return [
    '    <item>',
    `      <title>${xmlText(post.title)}</title>`,
    `      <link>${url}</link>`,
    `      <guid isPermaLink="true">${url}</guid>`,
    ...(post.publishedAt
      ? [`      <pubDate>${post.publishedAt.toUTCString()}</pubDate>`]
      : []),
    `      <description>${xmlText(post.excerpt)}</description>`,
    ...post.tags.map((tag) => `      <category>${xmlText(tag)}</category>`),
    '    </item>',
  ].join('\n');
}

/** The RSS feed of the posts, which come newest first. */
export function rssXml(posts: Post[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${xmlText(FEED_TITLE)}</title>`,
    `    <link>${SITE_URL}/blog</link>`,
    `    <atom:link href="${FEED_URL}" rel="self" type="application/rss+xml" />`,
    `    <description>${xmlText(BLOG_DESCRIPTION)}</description>`,
    ...posts.slice(0, FEED_LIMIT).map(itemXml),
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
