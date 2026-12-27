import type { Post } from '@/posts';
import { FEED_TITLE, fromEmbedded, type HeadMeta } from '@/util/seo';

/** Every head element that describes one page. */
const PAGE_ELEMENTS = [
  'meta[name="description"]',
  'meta[name="robots"]',
  'link[rel="canonical"]',
  'meta[property^="og:"]',
  'meta[property^="article:"]',
  'meta[name^="twitter:"]',
  'script[type="application/ld+json"]',
  'link[rel="alternate"][type="application/rss+xml"]',
].join(', ');

function element(tag: string, attrs: Record<string, string>): HTMLElement {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs))
    el.setAttribute(name, value);
  return el;
}

function pageElements(meta: HeadMeta): HTMLElement[] {
  const elements = [
    element('meta', { name: 'description', content: meta.description }),
  ];
  if (meta.canonical !== null) {
    elements.push(element('link', { rel: 'canonical', href: meta.canonical }));
  }
  if (meta.robots !== null) {
    elements.push(element('meta', { name: 'robots', content: meta.robots }));
  }
  for (const { attr, key, content } of meta.tags) {
    elements.push(element('meta', { [attr]: key, content }));
  }
  if (meta.feed !== undefined) {
    elements.push(
      element('link', {
        rel: 'alternate',
        type: 'application/rss+xml',
        href: meta.feed,
        title: FEED_TITLE,
      }),
    );
  }
  for (const data of meta.jsonLd) {
    const script = element('script', { type: 'application/ld+json' });
    script.textContent = JSON.stringify(data);
    elements.push(script);
  }
  return elements;
}

/**
 * Makes document.head describe this page, in place of what it said before.
 * Call the returned function to put the old head back, before the next page
 * sets its own.
 */
export function setHead(meta: HeadMeta): () => void {
  const previousTitle = document.title;
  const previous = [...document.head.querySelectorAll(PAGE_ELEMENTS)];
  for (const el of previous) el.remove();

  document.title = meta.title;
  const added = pageElements(meta);
  document.head.append(...added);

  return () => {
    for (const el of added) el.remove();
    document.head.append(...previous);
    document.title = previousTitle;
  };
}

/**
 * The post the blog's function wrote into the page, when it is the one at this
 * slug. The script is read once, so a later visit fetches the post as usual.
 */
export function readEmbeddedPost(slug: string): Post | null {
  const script = document.querySelector(
    'script#post-data[type="application/json"]',
  );
  if (!script) return null;
  script.remove();
  let data: unknown;
  try {
    data = JSON.parse(script.textContent);
  } catch {
    return null;
  }
  const post = fromEmbedded(data);
  return post?.slug === slug ? post : null;
}
