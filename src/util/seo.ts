// The head of each page, as data: the build and the blog's function write it
// into the HTML with headHtml(), and the browser applies it with setHead()
// (util/head.ts). The home page loads this file, so it imports only types.
import type { Post } from '@/posts';
import type { ProjectPage } from '@/projects';

export const SITE_URL = 'https://spanion.in';
export const SITE_NAME = 'spanion.in';
export const AUTHOR_NAME = 'Ankit Kumar Pandit';
export const DEFAULT_IMAGE: { url: string; width: 512; height: 512 } = {
  url: `${SITE_URL}/images/logo/logo-512x512.webp`,
  width: 512,
  height: 512,
};

export interface HeadTag {
  attr: 'name' | 'property';
  key: string;
  content: string;
}

export interface HeadMeta {
  title: string;
  description: string;
  /** null on the 404 page and the blog manager. */
  canonical: string | null;
  robots: string | null;
  /** Open Graph, article:* and Twitter tags, in order. */
  tags: HeadTag[];
  jsonLd: object[];
  /** The address of the RSS feed, on the blog's pages. */
  feed?: string;
}

interface Image {
  url: string;
  width: number;
  height: number;
  alt?: string;
}

export const BLOG_TITLE = `Blog — ${AUTHOR_NAME}`;
export const BLOG_DESCRIPTION = `Writing by ${AUTHOR_NAME} on tech, travel and everything else.`;
export const FEED_URL = `${SITE_URL}/blog/rss.xml`;
export const FEED_TITLE = `${AUTHOR_NAME} — Blog`;

const HOME_URL = `${SITE_URL}/`;
const BLOG_URL = `${SITE_URL}/blog`;
const HOME_TITLE = `${AUTHOR_NAME} — Software Engineer`;

const property = (key: string, content: string): HeadTag => ({
  attr: 'property',
  key,
  content,
});
const named = (key: string, content: string): HeadTag => ({
  attr: 'name',
  key,
  content,
});

/** The Open Graph and Twitter tags of a page's link preview. */
function previewTags(page: {
  type: 'website' | 'article';
  url: string;
  title: string;
  description: string;
  image: Image;
  card: 'summary' | 'summary_large_image';
  extra?: HeadTag[];
}): HeadTag[] {
  const { image } = page;
  return [
    property('og:type', page.type),
    property('og:url', page.url),
    property('og:title', page.title),
    property('og:description', page.description),
    property('og:site_name', SITE_NAME),
    property('og:image', image.url),
    property('og:image:width', String(image.width)),
    property('og:image:height', String(image.height)),
    ...(image.alt ? [property('og:image:alt', image.alt)] : []),
    ...(page.extra ?? []),
    named('twitter:card', page.card),
    named('twitter:title', page.title),
    named('twitter:description', page.description),
    named('twitter:image', image.url),
  ];
}

export function homeHead(): HeadMeta {
  const preview =
    'Portfolio of Ankit Kumar Pandit: projects, skills and experience.';
  return {
    title: HOME_TITLE,
    description:
      'Portfolio of Ankit Kumar Pandit, a software engineer building web and mobile apps with Vue, React and Node.js. Projects, skills and experience.',
    canonical: HOME_URL,
    robots: null,
    tags: previewTags({
      type: 'website',
      url: HOME_URL,
      title: HOME_TITLE,
      description: preview,
      image: DEFAULT_IMAGE,
      card: 'summary',
    }),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: AUTHOR_NAME,
        url: HOME_URL,
        jobTitle: 'Software Engineer',
        sameAs: [
          'https://github.com/AKAspanion',
          'https://www.linkedin.com/in/spanion',
          'https://www.instagram.com/spanionkumar',
          'https://www.facebook.com/AKAspanion',
        ],
      },
    ],
  };
}

export function privacyHead(title: string): HeadMeta {
  const url = `${SITE_URL}/privacy`;
  const description = `How ${SITE_NAME}, the portfolio of ${AUTHOR_NAME}, handles data: what your browser stores, and the ads, fonts and hosting it uses from Google.`;
  return {
    title,
    description,
    canonical: url,
    robots: null,
    tags: previewTags({
      type: 'website',
      url,
      title,
      description,
      image: DEFAULT_IMAGE,
      card: 'summary',
    }),
    jsonLd: [],
  };
}

export function projectHead(project: ProjectPage): HeadMeta {
  const url = `${SITE_URL}/projects/${project.slug}`;
  const title = `${project.name} — ${AUTHOR_NAME}`;
  const image = {
    url: `${SITE_URL}${project.cover.src}`,
    width: project.cover.width,
    height: project.cover.height,
    alt: project.cover.alt,
  };
  return {
    title,
    description: project.summary,
    canonical: url,
    robots: null,
    tags: previewTags({
      type: 'article',
      url,
      title,
      description: project.summary,
      image,
      card: 'summary_large_image',
      extra: [
        property('article:published_time', project.published),
        property('article:modified_time', project.updated),
      ],
    }),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: project.name,
        description: project.summary,
        image: image.url,
        datePublished: project.published,
        dateModified: project.updated,
        inLanguage: 'en',
        mainEntityOfPage: url,
        author: { '@type': 'Person', name: AUTHOR_NAME, url: HOME_URL },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: HOME_URL },
          { '@type': 'ListItem', position: 2, name: project.name, item: url },
        ],
      },
    ],
  };
}

/** The address in its normal form when it is https, or null. */
export function httpsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === 'https:' ? url.href : null;
}

export function pageTitle(post: Pick<Post, 'title' | 'seoTitle'>): string {
  return `${post.seoTitle || post.title} — ${AUTHOR_NAME}`;
}

const MAX_DESCRIPTION = 160;

/** The SEO description, or as many whole words of the excerpt as fit. */
export function pageDescription(
  post: Pick<Post, 'excerpt' | 'seoDescription'>,
): string {
  const { excerpt, seoDescription } = post;
  if (seoDescription) return seoDescription;
  if (excerpt.length <= MAX_DESCRIPTION) return excerpt;

  const room = MAX_DESCRIPTION - 1;
  const space = excerpt.lastIndexOf(' ', room);
  const cut = excerpt
    .slice(0, space > 0 ? space : room)
    // Without a space, the cut can fall inside a surrogate pair.
    .replace(/[\uD800-\uDBFF]$/, '');
  return `${cut}…`;
}

export function postUrl(slug: string): string {
  return `${BLOG_URL}/${slug}`;
}

/** The cover when it has an https address, and the site's logo otherwise. */
function postImage({ cover }: Post): { image: Image; isCover: boolean } {
  const url = httpsUrl(cover?.url);
  if (!cover || !url) return { image: DEFAULT_IMAGE, isCover: false };
  const { width, height, alt } = cover;
  return { image: { url, width, height, alt }, isCover: true };
}

const breadcrumbs = (...pages: { name: string; item: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: pages.map((page, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    ...page,
  })),
});
const HOME_CRUMB = { name: 'Home', item: HOME_URL };
const BLOG_CRUMB = { name: 'Blog', item: BLOG_URL };

export function postHead(post: Post): HeadMeta {
  const title = pageTitle(post);
  const description = pageDescription(post);
  const url = postUrl(post.slug);
  const { image, isCover } = postImage(post);
  return {
    title,
    description,
    canonical: url,
    robots: null,
    tags: previewTags({
      type: 'article',
      url,
      title,
      description,
      image,
      card: isCover ? 'summary_large_image' : 'summary',
      extra: [
        property('og:locale', post.lang === 'hi' ? 'hi_IN' : 'en_IN'),
        ...(post.publishedAt
          ? [property('article:published_time', post.publishedAt.toISOString())]
          : []),
        property('article:modified_time', post.updatedAt.toISOString()),
        ...post.tags.map((tag) => property('article:tag', tag)),
      ],
    }),
    jsonLd: postJsonLd(post),
    feed: FEED_URL,
  };
}

export function postJsonLd(post: Post): object[] {
  const url = postUrl(post.slug);
  const person = { '@type': 'Person', name: AUTHOR_NAME, url: HOME_URL };
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: pageDescription(post),
      image: postImage(post).image.url,
      ...(post.publishedAt && {
        datePublished: post.publishedAt.toISOString(),
      }),
      dateModified: post.updatedAt.toISOString(),
      inLanguage: post.lang,
      keywords: post.tags,
      mainEntityOfPage: url,
      author: person,
      publisher: person,
    },
    breadcrumbs(HOME_CRUMB, BLOG_CRUMB, { name: post.title, item: url }),
  ];
}

/** The blog list's head. Its JSON-LD needs the posts: see listJsonLd(). */
export function listHead(opts: { tag?: string }): HeadMeta {
  return {
    title: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    canonical: BLOG_URL,
    robots: opts.tag === undefined ? null : 'noindex, follow',
    tags: previewTags({
      type: 'website',
      url: BLOG_URL,
      title: BLOG_TITLE,
      description: BLOG_DESCRIPTION,
      image: DEFAULT_IMAGE,
      card: 'summary',
    }),
    jsonLd: [],
    feed: FEED_URL,
  };
}

export function listJsonLd(posts: Pick<Post, 'title' | 'slug'>[]): object[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: BLOG_TITLE,
      description: BLOG_DESCRIPTION,
      url: BLOG_URL,
      blogPost: posts.map((post) => ({
        '@type': 'BlogPosting',
        headline: post.title,
        url: postUrl(post.slug),
      })),
    },
    breadcrumbs(HOME_CRUMB, BLOG_CRUMB),
  ];
}

export function notFoundHead(): HeadMeta {
  return {
    title: `Page not found — ${AUTHOR_NAME}`,
    description: "This page doesn't exist.",
    canonical: null,
    robots: 'noindex',
    tags: [],
    jsonLd: [],
  };
}

/** The head of the blog manager's screens, which no search engine may list. */
export function managerHead(title: string): HeadMeta {
  return {
    title: `${title} — ${AUTHOR_NAME}`,
    description: `Where the owner of ${SITE_NAME} writes the blog.`,
    canonical: null,
    robots: 'noindex',
    tags: [],
    jsonLd: [],
  };
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char);

/** JSON to put in a script element: no value can close it or start a comment. */
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(
    /[<>&\u2028\u2029]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

/** The head's HTML, safe to write into a page whatever the values hold. */
export function headHtml(meta: HeadMeta): string {
  const lines = [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}" />`,
  ];
  if (meta.canonical !== null) {
    lines.push(`<link rel="canonical" href="${escape(meta.canonical)}" />`);
  }
  if (meta.robots !== null) {
    lines.push(`<meta name="robots" content="${escape(meta.robots)}" />`);
  }
  for (const { attr, key, content } of meta.tags) {
    lines.push(
      `<meta ${attr}="${escape(key)}" content="${escape(content)}" />`,
    );
  }
  if (meta.feed !== undefined) {
    lines.push(
      `<link rel="alternate" type="application/rss+xml" href="${escape(meta.feed)}" title="${escape(FEED_TITLE)}" />`,
    );
  }
  if (meta.jsonLd.length > 0) {
    const data = meta.jsonLd.length === 1 ? meta.jsonLd[0] : meta.jsonLd;
    lines.push(
      `<script type="application/ld+json">${jsonForScript(data)}</script>`,
    );
  }
  return lines.join('\n');
}

/** A post as the function writes it into its page, for the browser to read. */
export type EmbeddedPost = Omit<
  Post,
  'createdAt' | 'updatedAt' | 'publishedAt'
> & {
  /** ISO 8601, as the other two dates. */
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

export function toEmbedded(post: Post): EmbeddedPost {
  return {
    ...post,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    publishedAt: post.publishedAt?.toISOString() ?? null,
  };
}

const isString = (value: unknown) => typeof value === 'string';
const isNumber = (value: unknown) => typeof value === 'number';
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
/** A date exactly as toISOString() writes it. */
const isIsoDate = (value: unknown) =>
  typeof value === 'string' &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString() === value;

const isCover = (value: unknown) =>
  isRecord(value) &&
  [value.url, value.path, value.alt].every(isString) &&
  [value.width, value.height].every(isNumber);

function isEmbeddedPost(data: unknown): data is EmbeddedPost {
  return (
    isRecord(data) &&
    [
      data.id,
      data.title,
      data.slug,
      data.excerpt,
      data.seoTitle,
      data.seoDescription,
    ].every(isString) &&
    (data.cover === null || isCover(data.cover)) &&
    Array.isArray(data.tags) &&
    data.tags.every(isString) &&
    (data.lang === 'en' || data.lang === 'hi') &&
    isRecord(data.content) &&
    data.content.type === 'doc' &&
    (data.status === 'draft' || data.status === 'published') &&
    isNumber(data.readingMinutes) &&
    isIsoDate(data.createdAt) &&
    isIsoDate(data.updatedAt) &&
    (data.publishedAt === null || isIsoDate(data.publishedAt))
  );
}

/** The post toEmbedded() wrote, or null when the data has another shape. */
export function fromEmbedded(data: unknown): Post | null {
  if (!isEmbeddedPost(data)) return null;
  return {
    ...data,
    createdAt: new Date(data.createdAt),
    updatedAt: new Date(data.updatedAt),
    publishedAt: data.publishedAt === null ? null : new Date(data.publishedAt),
  };
}
