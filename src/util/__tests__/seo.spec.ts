import { describe, expect, it } from 'vitest';

import type { Post } from '@/posts';
import { findProject, projectPages } from '@/projects';
import {
  DEFAULT_IMAGE,
  FEED_URL,
  fromEmbedded,
  headHtml,
  homeHead,
  jsonForScript,
  listHead,
  listJsonLd,
  notFoundHead,
  pageDescription,
  pageTitle,
  postHead,
  postJsonLd,
  postUrl,
  privacyHead,
  projectHead,
  toEmbedded,
  type HeadMeta,
} from '@/util/seo';

const tag = (meta: HeadMeta, key: string) =>
  meta.tags.find((t) => t.key === key)?.content;

const types = (meta: HeadMeta) =>
  meta.jsonLd.map((entry) => (entry as { '@type': string })['@type']);

describe('projectHead', () => {
  const head = () => projectHead(findProject('flashcards')!);

  it('names the project page', () => {
    expect(head().canonical).toBe('https://spanion.in/projects/flashcards');
    expect(head().title).toBe('Flashcards — Ankit Kumar Pandit');
    expect(head().description).toBe(findProject('flashcards')!.summary);
    expect(head().robots).toBeNull();
  });

  it('describes it as an article with a breadcrumb trail', () => {
    expect(tag(head(), 'og:type')).toBe('article');
    expect(types(head())).toEqual(['Article', 'BreadcrumbList']);
    expect(head().jsonLd[0]).toMatchObject({
      author: { '@type': 'Person', name: 'Ankit Kumar Pandit' },
      image: 'https://spanion.in/images/ss/fc.webp',
    });
  });

  it('previews with the screenshot', () => {
    expect(tag(head(), 'og:image')).toBe(
      'https://spanion.in/images/ss/fc.webp',
    );
    expect(tag(head(), 'twitter:image')).toBe(
      'https://spanion.in/images/ss/fc.webp',
    );
    expect(tag(head(), 'twitter:card')).toBe('summary_large_image');
  });
});

describe('homeHead', () => {
  it('keeps the home page title and Person, with the logo as its image', () => {
    const head = homeHead();
    expect(head.title).toBe('Ankit Kumar Pandit — Software Engineer');
    expect(head.canonical).toBe('https://spanion.in/');
    expect(types(head)).toEqual(['Person']);
    expect(tag(head, 'og:image')).toBe(DEFAULT_IMAGE.url);
  });
});

describe('privacyHead', () => {
  it('names the privacy page with the title it is given', () => {
    const head = privacyHead('गोपनीयता नीति');
    expect(head.title).toBe('गोपनीयता नीति');
    expect(head.canonical).toBe('https://spanion.in/privacy');
    expect(head.description.length).toBeGreaterThan(0);
  });
});

describe('notFoundHead', () => {
  it('is kept out of the index and has no canonical address', () => {
    expect(notFoundHead().robots).toBe('noindex');
    expect(notFoundHead().canonical).toBeNull();
  });
});

describe('headHtml', () => {
  const hostile: HeadMeta = {
    title: '</title><script>alert(1)</script>',
    description: `"><script>alert('x')</script>&`,
    canonical: 'https://spanion.in/"><script>',
    robots: '"><script>',
    tags: [{ attr: 'property', key: 'og:"><b', content: '"><script>' }],
    jsonLd: [{ name: '</script><script>alert(1)</script>' }],
  };

  const parse = (html: string) =>
    new DOMParser().parseFromString(
      `<!doctype html><head>${html}</head><body></body>`,
      'text/html',
    );

  it('lets no value open a tag or close a quote', () => {
    const html = headHtml(hostile);
    expect(html).toContain('&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)');
    const doc = parse(html);
    expect(doc.querySelectorAll('script')).toHaveLength(1);
    expect(doc.querySelectorAll('b')).toHaveLength(0);
    expect(doc.body.children).toHaveLength(0);
    expect(
      doc.querySelector('meta[name="description"]')?.getAttribute('content'),
    ).toBe(hostile.description);
  });

  it('keeps </script> inside JSON-LD from ending it', () => {
    const html = headHtml(hostile);
    expect(html.match(/<\/script>/gi)).toHaveLength(1);
    expect(html).toContain('\\u003c/script\\u003e');
    const script = parse(html).querySelector('script');
    expect(JSON.parse(script!.textContent)).toEqual(hostile.jsonLd[0]);
  });

  it('writes no canonical link or robots tag when there is none', () => {
    const html = headHtml({ ...hostile, canonical: null, robots: null });
    expect(html).toContain('<title>');
    expect(html).not.toContain('canonical');
    expect(html).not.toContain('name="robots"');
  });

  it('writes one script holding every JSON-LD entry', () => {
    const doc = parse(headHtml(projectHead(projectPages[0]!)));
    const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0]!.textContent)).toHaveLength(2);
  });
});

const COVER = {
  url: 'https://images.example/goa.webp',
  path: 'blog/id1/goa.webp',
  alt: 'A beach in Goa',
  width: 1600,
  height: 900,
};

const makePost = (changes: Partial<Post> = {}): Post => ({
  id: 'id1',
  title: 'Goa',
  slug: 'goa-trip',
  excerpt: 'Three days by the sea.',
  seoTitle: '',
  seoDescription: '',
  cover: COVER,
  tags: ['travel', 'goa'],
  lang: 'en',
  content: { type: 'doc', content: [] },
  status: 'published',
  readingMinutes: 2,
  createdAt: new Date('2026-01-01T10:00:00.000Z'),
  updatedAt: new Date('2026-01-05T10:00:00.000Z'),
  publishedAt: new Date('2026-01-02T10:00:00.000Z'),
  ...changes,
});

const PERSON = {
  '@type': 'Person',
  name: 'Ankit Kumar Pandit',
  url: 'https://spanion.in/',
};

describe('headHtml, for the feed', () => {
  it('links the feed only when the page has one', () => {
    const html = headHtml({ ...notFoundHead(), feed: FEED_URL });
    expect(html).toContain(
      '<link rel="alternate" type="application/rss+xml" href="https://spanion.in/blog/rss.xml" title="Ankit Kumar Pandit — Blog" />',
    );
    expect(headHtml(notFoundHead())).not.toContain('alternate');
  });
});

describe('jsonForScript', () => {
  it('holds nothing that could end the script, and reads back the same', () => {
    const value = { text: '</script><!-- & \u2028 \u2029', list: [1, null] };
    const json = jsonForScript(value);
    expect(json).not.toMatch(/[<>&\u2028\u2029]/);
    expect(json).toContain('\\u2028');
    expect(JSON.parse(json)).toEqual(value);
  });
});

describe('pageTitle', () => {
  it('uses the SEO title when there is one', () => {
    expect(pageTitle({ title: 'Goa', seoTitle: '' })).toBe(
      'Goa — Ankit Kumar Pandit',
    );
    expect(pageTitle({ title: 'Goa', seoTitle: 'Goa in 3 days' })).toBe(
      'Goa in 3 days — Ankit Kumar Pandit',
    );
  });
});

describe('pageDescription', () => {
  const describeExcerpt = (excerpt: string) =>
    pageDescription({ excerpt, seoDescription: '' });

  it('uses the SEO description when there is one', () => {
    expect(pageDescription({ excerpt: 'a', seoDescription: 'b' })).toBe('b');
  });

  it('keeps a short excerpt as it is', () => {
    for (const length of [120, 160]) {
      const excerpt = 'word '.repeat(40).slice(0, length - 1) + '.';
      expect(describeExcerpt(excerpt)).toBe(excerpt);
    }
  });

  it('cuts a long excerpt between words', () => {
    // Its last space before 159 is at 155.
    const excerpt = 'words '.repeat(50);
    expect(describeExcerpt(excerpt)).toBe(`${excerpt.slice(0, 155)}…`);
    // A word that ends exactly at 159 is kept whole.
    const exact = `${'a'.repeat(159)} ${'b'.repeat(140)}`;
    expect(describeExcerpt(exact)).toBe(`${'a'.repeat(159)}…`);
  });

  it('cuts an excerpt without spaces, and never through a character', () => {
    expect(describeExcerpt('a'.repeat(300))).toHaveLength(160);
    expect(describeExcerpt(`a${'😀'.repeat(149)}`)).toBe(
      `a${'😀'.repeat(79)}…`,
    );
    expect(describeExcerpt('😀'.repeat(150))).toBe(`${'😀'.repeat(79)}…`);
  });
});

describe('postHead', () => {
  it('describes a post with a cover', () => {
    const post = makePost();
    const head = postHead(post);
    expect(postUrl('goa-trip')).toBe('https://spanion.in/blog/goa-trip');
    expect(head).toMatchObject({
      title: 'Goa — Ankit Kumar Pandit',
      description: 'Three days by the sea.',
      canonical: 'https://spanion.in/blog/goa-trip',
      robots: null,
      jsonLd: postJsonLd(post),
      feed: 'https://spanion.in/blog/rss.xml',
    });
    expect(head.tags.map((t) => [t.attr, t.key, t.content])).toEqual([
      ['property', 'og:type', 'article'],
      ['property', 'og:url', 'https://spanion.in/blog/goa-trip'],
      ['property', 'og:title', 'Goa — Ankit Kumar Pandit'],
      ['property', 'og:description', 'Three days by the sea.'],
      ['property', 'og:site_name', 'spanion.in'],
      ['property', 'og:image', COVER.url],
      ['property', 'og:image:width', '1600'],
      ['property', 'og:image:height', '900'],
      ['property', 'og:image:alt', 'A beach in Goa'],
      ['property', 'og:locale', 'en_IN'],
      ['property', 'article:published_time', '2026-01-02T10:00:00.000Z'],
      ['property', 'article:modified_time', '2026-01-05T10:00:00.000Z'],
      ['property', 'article:tag', 'travel'],
      ['property', 'article:tag', 'goa'],
      ['name', 'twitter:card', 'summary_large_image'],
      ['name', 'twitter:title', 'Goa — Ankit Kumar Pandit'],
      ['name', 'twitter:description', 'Three days by the sea.'],
      ['name', 'twitter:image', COVER.url],
    ]);
  });

  it('names a Hindi post’s locale', () => {
    expect(tag(postHead(makePost({ lang: 'hi' })), 'og:locale')).toBe('hi_IN');
  });

  it('uses the logo when there is no cover', () => {
    const head = postHead(makePost({ cover: null }));
    expect(tag(head, 'og:image')).toBe(
      'https://spanion.in/images/logo/logo-512x512.webp',
    );
    expect(tag(head, 'og:image:width')).toBe('512');
    expect(tag(head, 'og:image:height')).toBe('512');
    expect(tag(head, 'og:image:alt')).toBeUndefined();
    expect(tag(head, 'twitter:card')).toBe('summary');
  });

  it.each([
    'http://images.example/goa.webp',
    'javascript:alert(1)',
    'data:image/png,x',
    'nonsense',
  ])('uses the logo when the cover is at %s', (url) => {
    const post = makePost({ cover: { ...COVER, url } });
    const head = postHead(post);
    expect(tag(head, 'og:image')).toBe(DEFAULT_IMAGE.url);
    expect(tag(head, 'twitter:image')).toBe(DEFAULT_IMAGE.url);
    expect(tag(head, 'twitter:card')).toBe('summary');
    expect(postJsonLd(post)[0]).toMatchObject({ image: DEFAULT_IMAGE.url });
  });
});

describe('postJsonLd', () => {
  it('gives the post and its breadcrumb trail', () => {
    expect(postJsonLd(makePost({ lang: 'hi' }))).toEqual([
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: 'Goa',
        description: 'Three days by the sea.',
        image: COVER.url,
        datePublished: '2026-01-02T10:00:00.000Z',
        dateModified: '2026-01-05T10:00:00.000Z',
        inLanguage: 'hi',
        keywords: ['travel', 'goa'],
        mainEntityOfPage: 'https://spanion.in/blog/goa-trip',
        author: PERSON,
        publisher: PERSON,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://spanion.in/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: 'https://spanion.in/blog',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Goa',
            item: 'https://spanion.in/blog/goa-trip',
          },
        ],
      },
    ]);
  });
});

describe('listHead', () => {
  it('describes the blog', () => {
    const head = listHead({});
    expect(head).toMatchObject({
      title: 'Blog — Ankit Kumar Pandit',
      description:
        'Writing by Ankit Kumar Pandit on tech, travel and everything else.',
      canonical: 'https://spanion.in/blog',
      robots: null,
      jsonLd: [],
      feed: 'https://spanion.in/blog/rss.xml',
    });
    expect(tag(head, 'og:type')).toBe('website');
    expect(tag(head, 'og:image')).toBe(DEFAULT_IMAGE.url);
    expect(tag(head, 'twitter:card')).toBe('summary');
  });

  it('keeps a tag filter out of the index', () => {
    const head = listHead({ tag: 'travel' });
    expect(head.canonical).toBe('https://spanion.in/blog');
    expect(head.robots).toBe('noindex, follow');
  });
});

describe('listJsonLd', () => {
  it('lists the posts, and the breadcrumb trail', () => {
    const [blog, trail] = listJsonLd([
      { title: 'Goa', slug: 'goa-trip' },
      { title: 'Vue', slug: 'vue' },
    ]);
    expect(blog).toMatchObject({
      '@type': 'Blog',
      url: 'https://spanion.in/blog',
      blogPost: [
        {
          '@type': 'BlogPosting',
          headline: 'Goa',
          url: 'https://spanion.in/blog/goa-trip',
        },
        {
          '@type': 'BlogPosting',
          headline: 'Vue',
          url: 'https://spanion.in/blog/vue',
        },
      ],
    });
    expect(trail).toMatchObject({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { position: 1, name: 'Home', item: 'https://spanion.in/' },
        { position: 2, name: 'Blog', item: 'https://spanion.in/blog' },
      ],
    });
  });
});

describe('an embedded post', () => {
  const throughPage = (post: Post): unknown =>
    JSON.parse(jsonForScript(toEmbedded(post)));

  it.each([
    ['published', makePost()],
    ['a draft without a cover', makePost({ cover: null, publishedAt: null })],
  ])('reads back the same: %s', (_name, post) => {
    expect(toEmbedded(post).createdAt).toBe('2026-01-01T10:00:00.000Z');
    expect(fromEmbedded(toEmbedded(post))).toEqual(post);
    expect(fromEmbedded(throughPage(post))).toEqual(post);
  });

  it.each([null, undefined, 'text', 1, []])('is not %j', (data) => {
    expect(fromEmbedded(data)).toBeNull();
  });

  it.each([
    ['slug', undefined],
    ['title', 1],
    ['updatedAt', '5 January 2026'],
    ['updatedAt', '2026-13-45T00:00:00.000Z'],
    ['createdAt', null],
    ['publishedAt', undefined],
    ['tags', 'travel'],
    ['tags', [1]],
    ['lang', 'fr'],
    ['status', 'archived'],
    ['readingMinutes', '2'],
    ['content', null],
    ['content', { type: 'paragraph' }],
    ['cover', undefined],
    ['cover', { url: 'https://images.example/goa.webp' }],
  ])('is refused when its %s is %j', (key, value) => {
    expect(
      fromEmbedded({ ...toEmbedded(makePost()), [key]: value }),
    ).toBeNull();
  });
});
