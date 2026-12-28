import type { Post } from '@/posts';

/** What the build writes to dist/app.html, in short. */
export const SHELL = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <!-- seo:start -->
    <meta name="robots" content="noindex" />
    <!-- seo:end -->
    <script type="module" src="/assets/index.js"></script>
  </head>
  <body>
    <div id="app"></div>
  </body>
</html>
`;

export const makePost = (changes: Partial<Post> = {}): Post => ({
  id: 'p1',
  title: 'Goa trip',
  slug: 'goa-trip',
  excerpt: 'Three days by the sea.',
  seoTitle: '',
  seoDescription: '',
  cover: {
    url: 'https://firebasestorage.googleapis.com/v0/b/demo/o/a.webp?alt=media&token=t',
    path: 'blog/p1/a.webp',
    alt: 'A beach',
    width: 1200,
    height: 800,
  },
  tags: ['travel', 'goa'],
  lang: 'en',
  content: {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'We took a bus.' }],
      },
    ],
  },
  status: 'published',
  readingMinutes: 1,
  createdAt: new Date('2026-12-20T08:00:00.000Z'),
  updatedAt: new Date('2026-12-24T09:30:00.000Z'),
  publishedAt: new Date('2026-12-21T10:00:00.000Z'),
  ...changes,
});

const HOSTILE_TITLE = '</script><script>alert(1)</script>';
const HOSTILE_EXCERPT = '"><img src=x onerror=alert(1)>';

export const hostilePost = () =>
  makePost({
    title: HOSTILE_TITLE,
    excerpt: HOSTILE_EXCERPT,
    tags: [HOSTILE_EXCERPT],
    cover: {
      url: 'https://spanion.in/a.webp',
      path: 'blog/p1/a.webp',
      alt: HOSTILE_EXCERPT,
      width: 1,
      height: 1,
    },
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: HOSTILE_TITLE + HOSTILE_EXCERPT }],
        },
      ],
    },
  });
