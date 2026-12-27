// @vitest-environment node
import type { Request, Response } from 'firebase-functions/v2/https';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';

import type { Post } from '@/posts';
import { fromEmbedded } from '@/util/seo';

import { handle, seo, type Deps } from '../index';
import { FIRESTORE_TIMEOUT_MS } from '../pages';
import { hostilePost, makePost, SHELL } from './fixtures';

/** The parts of each query, as the code gave them. */
const queries = vi.hoisted((): unknown[][] => []);
const docs = vi.hoisted((): { id: string; data(): unknown }[] => []);

vi.mock('firebase-admin/app', () => ({
  getApps: () => [],
  initializeApp: () => ({}),
}));
vi.mock('firebase-admin/firestore', () => ({
  getFirestore: () => ({
    collection(path: string) {
      const parts: unknown[] = [['collection', path]];
      queries.push(parts);
      const query = {
        where: (...args: unknown[]) => add('where', args),
        orderBy: (...args: unknown[]) => add('orderBy', args),
        limit: (...args: unknown[]) => add('limit', args),
        get: () => Promise.resolve({ docs }),
      };
      function add(name: string, args: unknown[]) {
        parts.push([name, ...args]);
        return query;
      }
      return query;
    },
  }),
}));

const HIT = 'public, max-age=300, s-maxage=600';
const MISS = 'public, max-age=60, s-maxage=300';

interface Answer {
  status: number;
  headers: Record<string, string>;
  body: string;
}

async function ask(
  url: string,
  deps?: Deps,
  { method = 'GET', query }: { method?: string; query?: unknown } = {},
): Promise<Answer> {
  const { pathname, searchParams } = new URL(url, 'https://spanion.in');
  const answer: Answer = { status: 200, headers: {}, body: '' };
  const res = {
    status(code: number) {
      answer.status = code;
      return res;
    },
    set(headers: Record<string, string>) {
      Object.assign(answer.headers, headers);
      return res;
    },
    send(body: string) {
      answer.body = body;
      return res;
    },
  };
  const req = {
    method,
    path: pathname,
    query: query ?? Object.fromEntries(searchParams),
  };
  await handle(req as unknown as Request, res as unknown as Response, deps);
  return answer;
}

const fakeDeps = (posts: Post[] = [makePost()]) => ({
  getShell: vi.fn<Deps['getShell']>(() => Promise.resolve(SHELL)),
  findPost: vi.fn<Deps['findPost']>((slug) =>
    Promise.resolve(posts.find((post) => post.slug === slug) ?? null),
  ),
  latestPosts: vi.fn<Deps['latestPosts']>((limit) =>
    Promise.resolve(posts.slice(0, limit)),
  ),
  allPosts: vi.fn<Deps['allPosts']>(() => Promise.resolve(posts)),
});

let logged: MockInstance<typeof console.error>;

beforeEach(() => {
  logged = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  queries.length = 0;
  docs.length = 0;
});

describe('GET /blog/<slug>', () => {
  it('answers a published post', async () => {
    const { status, headers, body } = await ask('/blog/goa-trip', fakeDeps());
    expect(status).toBe(200);
    expect(headers['Cache-Control']).toBe(HIT);
    expect(headers['Content-Type']).toBe('text/html; charset=utf-8');
    expect(body).toContain('<title>Goa trip — Ankit Kumar Pandit</title>');
    expect(body).not.toContain('noindex');
    expect(body).toContain('<article lang="en">');
    const data = /<script id="post-data" type="application\/json">(.*?)</.exec(
      body,
    );
    expect(fromEmbedded(JSON.parse(data?.[1] ?? 'null'))).toEqual(makePost());
    expect(logged).not.toHaveBeenCalled();
  });

  it('answers the same with a slash at the end, and to HEAD', async () => {
    const deps = fakeDeps();
    expect((await ask('/blog/goa-trip/', deps)).status).toBe(200);
    expect((await ask('/blog/goa-trip', deps, { method: 'HEAD' })).status).toBe(
      200,
    );
  });

  it.each([
    '/blog/Bad_Slug',
    '/blog/manage',
    '/blog/manage-x/y',
    '/blog/goa-trip/y',
    '/blog/%2e%2e%2fposts',
    `/blog/${'a'.repeat(101)}`,
    '/blogs',
    '/',
  ])('answers 404 for %s without a query', async (path) => {
    const deps = fakeDeps();
    const { status, headers, body } = await ask(path, deps);
    expect(status).toBe(404);
    expect(headers['Cache-Control']).toBe(MISS);
    expect(body).toContain('<meta name="robots" content="noindex" />');
    expect(body).toContain('<title>Page not found');
    expect(deps.findPost).not.toHaveBeenCalled();
    expect(deps.latestPosts).not.toHaveBeenCalled();
  });

  it('answers 404 for a post that is not there', async () => {
    const deps = fakeDeps();
    const { status, headers, body } = await ask('/blog/nope', deps);
    expect(deps.findPost).toHaveBeenCalledExactlyOnceWith('nope');
    expect(status).toBe(404);
    expect(headers['Cache-Control']).toBe(MISS);
    expect(body).toContain('<meta name="robots" content="noindex" />');
  });

  it('lets no hostile post out of its text', async () => {
    const post = hostilePost();
    const { status, body } = await ask('/blog/goa-trip', fakeDeps([post]));
    expect(status).toBe(200);
    expect(body).not.toContain('<script>alert');
    expect(body).not.toContain('<img src=x');
    expect(body).toContain('\\u003c/script\\u003e');
  });
});

describe('GET /blog', () => {
  const posts = Array.from({ length: 12 }, (_, i) =>
    makePost({ slug: `post-${i}`, title: `Post ${i}` }),
  );

  it('answers the list, naming the latest ten posts', async () => {
    const deps = fakeDeps(posts);
    const { status, headers, body } = await ask('/blog', deps);
    expect(deps.latestPosts).toHaveBeenCalledExactlyOnceWith(10);
    expect(status).toBe(200);
    expect(headers['Cache-Control']).toBe(HIT);
    expect(body).toContain('<title>Blog — Ankit Kumar Pandit</title>');
    expect(body).toContain('https://spanion.in/blog/post-9"');
    expect(body).not.toContain('post-10');
    expect(body).not.toContain('noindex');
  });

  it.each<[string, unknown]>([
    ['a tag', { tag: 'travel' }],
    ['an empty tag', { tag: '' }],
    ['two tags', { tag: ['a', 'b'] }],
    ['an object for a tag', { tag: { toString: 'x' } }],
    ['markup for a tag', { tag: '"><script>alert(1)</script>' }],
  ])('keeps %s out of search results', async (_, query) => {
    const { status, body } = await ask('/blog', fakeDeps(), { query });
    expect(status).toBe(200);
    expect(body).toContain('<meta name="robots" content="noindex, follow" />');
    expect(body).toContain(
      '<link rel="canonical" href="https://spanion.in/blog" />',
    );
    expect(body).not.toContain('<script>alert');
  });
});

describe('the feed and the sitemap', () => {
  it('answers the feed with the latest 20 posts', async () => {
    const deps = fakeDeps();
    const { status, headers, body } = await ask('/blog/rss.xml', deps);
    expect(deps.latestPosts).toHaveBeenCalledExactlyOnceWith(20);
    expect(status).toBe(200);
    expect(headers['Content-Type']).toBe('application/rss+xml; charset=utf-8');
    expect(headers['Cache-Control']).toBe(HIT);
    expect(body).toContain('<title>Goa trip</title>');
    expect(deps.getShell).not.toHaveBeenCalled();
  });

  it('answers the sitemap', async () => {
    const { status, headers, body } = await ask('/sitemap.xml', fakeDeps());
    expect(status).toBe(200);
    expect(headers['Content-Type']).toBe('application/xml; charset=utf-8');
    expect(headers['Cache-Control']).toBe(HIT);
    expect(body).toContain('<loc>https://spanion.in/blog/goa-trip</loc>');
  });

  it.each([
    ['/blog/rss.xml', 'latestPosts'],
    ['/sitemap.xml', 'allPosts'],
  ] as const)('answers 503 for %s when Firestore fails', async (path, read) => {
    const deps = fakeDeps();
    deps[read].mockRejectedValue(
      Object.assign(new Error('no access to demo'), { code: 7 }),
    );
    const { status, headers, body } = await ask(path, deps);
    expect(status).toBe(503);
    expect(headers['Cache-Control']).toBe('no-store');
    expect(body).not.toContain('demo');
    expect(logged).toHaveBeenCalledExactlyOnceWith(`seo: ${read}`, 7);
  });

  it('answers 503 for the feed when Firestore never answers', async () => {
    vi.useFakeTimers();
    const deps = fakeDeps();
    deps.latestPosts.mockReturnValue(new Promise(() => {}));
    const answer = ask('/blog/rss.xml', deps);
    await vi.advanceTimersByTimeAsync(FIRESTORE_TIMEOUT_MS);
    expect((await answer).status).toBe(503);
  });
});

describe('when something fails', () => {
  const seoBlock = (body: string) =>
    /<!-- seo:start -->(.*?)<!-- seo:end -->/s.exec(body)?.[1]?.trim();

  it('answers the bare shell when Firestore takes over 5 s', async () => {
    vi.useFakeTimers();
    const deps = fakeDeps();
    deps.findPost.mockReturnValue(new Promise(() => {}));
    let answered = false;
    const answer = ask('/blog/goa-trip', deps).finally(() => (answered = true));
    await vi.advanceTimersByTimeAsync(FIRESTORE_TIMEOUT_MS - 1);
    expect(answered).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    const { status, headers, body } = await answer;
    expect(status).toBe(200);
    expect(headers['Cache-Control']).toBe('no-store');
    expect(seoBlock(body)).toBe('');
    expect(body).toContain('<div id="app"></div>');
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      'seo: findPost',
      'deadline-exceeded',
    );
  });

  it.each([
    ['/blog/goa-trip', 'findPost'],
    ['/blog', 'latestPosts'],
  ] as const)(
    'answers the bare shell for %s when Firestore refuses',
    async (path, read) => {
      const deps = fakeDeps();
      deps[read].mockRejectedValue(
        Object.assign(new Error('secret detail'), { code: 14 }),
      );
      const { status, headers, body } = await ask(path, deps);
      expect(status).toBe(200);
      expect(headers['Cache-Control']).toBe('no-store');
      expect(seoBlock(body)).toBe('');
      expect(logged).toHaveBeenCalledExactlyOnceWith(`seo: ${read}`, 14);
    },
  );

  it('answers the bare shell for a post it cannot render', async () => {
    const content = { type: 'doc', content: 'secret text' };
    const post = makePost({ content: content as unknown as Post['content'] });
    const { status, headers, body } = await ask(
      '/blog/goa-trip',
      fakeDeps([post]),
    );
    expect(status).toBe(200);
    expect(headers['Cache-Control']).toBe('no-store');
    expect(seoBlock(body)).toBe('');
    expect(logged).toHaveBeenCalledExactlyOnceWith('seo: render', 'TypeError');
  });

  it.each(['/blog', '/blog/goa-trip', '/blog/nope', '/blog/a/b'])(
    'answers 503 for %s without a shell',
    async (path) => {
      const deps = fakeDeps();
      deps.getShell.mockResolvedValue(null);
      const { status, headers } = await ask(path, deps);
      expect(status).toBe(503);
      expect(headers['Retry-After']).toBe('30');
      expect(headers['Cache-Control']).toBe('no-store');
    },
  );
});

it.each(['POST', 'PUT', 'DELETE', 'OPTIONS'])(
  'answers 405 to %s',
  async (method) => {
    const deps = fakeDeps();
    const { status, headers } = await ask('/blog', deps, { method });
    expect(status).toBe(405);
    expect(headers.Allow).toBe('GET, HEAD');
    expect(deps.latestPosts).not.toHaveBeenCalled();
    expect(deps.getShell).not.toHaveBeenCalled();
  },
);

describe('the real reads', () => {
  const PUBLISHED = ['where', 'status', '==', 'published'];
  const { id, ...fields } = makePost();
  const stamp = (date: Date | null) => date && { toDate: () => date };
  const stored = {
    ...fields,
    createdAt: stamp(fields.createdAt),
    updatedAt: stamp(fields.updatedAt),
    publishedAt: stamp(fields.publishedAt),
  };

  beforeEach(() => {
    const response = new globalThis.Response(SHELL);
    Object.defineProperty(response, 'url', { value: 'https://spanion.in/app' });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(response)),
    );
    docs.push({ id, data: () => stored });
  });

  it('look for one published post with the slug', async () => {
    const { status, body } = await ask('/blog/goa-trip');
    expect(status).toBe(200);
    expect(body).toContain('<title>Goa trip');
    expect(queries).toEqual([
      [
        ['collection', 'posts'],
        PUBLISHED,
        ['where', 'slug', '==', 'goa-trip'],
        ['limit', 1],
      ],
    ]);
  });

  it('take the latest published posts', async () => {
    expect((await ask('/blog/rss.xml')).status).toBe(200);
    expect(queries).toEqual([
      [
        ['collection', 'posts'],
        PUBLISHED,
        ['orderBy', 'publishedAt', 'desc'],
        ['limit', 20],
      ],
    ]);
  });

  it('take every published post for the sitemap', async () => {
    const { body } = await ask('/sitemap.xml');
    expect(body).toContain('https://spanion.in/blog/goa-trip');
    expect(queries).toEqual([[['collection', 'posts'], PUBLISHED]]);
  });
});

it('runs in Mumbai with a small, bounded size', () => {
  expect(seo.__endpoint).toMatchObject({
    region: ['asia-south1'],
    availableMemoryMb: 256,
    maxInstances: 10,
    timeoutSeconds: 30,
  });
});
