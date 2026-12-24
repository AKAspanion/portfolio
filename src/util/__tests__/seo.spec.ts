import { describe, expect, it } from 'vitest';

import { findProject, projectPages } from '@/projects';
import {
  DEFAULT_IMAGE,
  headHtml,
  homeHead,
  notFoundHead,
  privacyHead,
  projectHead,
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
    expect(html).toContain('\\u003c/script>');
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
