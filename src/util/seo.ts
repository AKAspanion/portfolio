// The head of each page, as data: the build writes it into the HTML with
// headHtml(), and the browser applies it with setHead() (util/head.ts).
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
  /** null on the 404 page. */
  canonical: string | null;
  robots: string | null;
  /** Open Graph, article:* and Twitter tags, in order. */
  tags: HeadTag[];
  jsonLd: object[];
}

interface Image {
  url: string;
  width: number;
  height: number;
  alt?: string;
}

const HOME_URL = `${SITE_URL}/`;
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

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char);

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
  if (meta.jsonLd.length > 0) {
    const data = meta.jsonLd.length === 1 ? meta.jsonLd[0] : meta.jsonLd;
    // No '<' at all, so no value can close the script element.
    const json = JSON.stringify(data).replaceAll('<', '\\u003c');
    lines.push(`<script type="application/ld+json">${json}</script>`);
  }
  return lines.join('\n');
}
