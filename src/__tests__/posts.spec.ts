import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getPublishedBySlug,
  listPublished,
  PAGE_SIZE,
  toPost,
  type PostCursor,
} from '@/posts';

const app = vi.hoisted(() => ({ name: 'app' }));
const initializeApp = vi.hoisted(() => vi.fn(() => app));
const getDocs = vi.hoisted(() => vi.fn());

vi.mock('firebase/app', () => ({ initializeApp }));
// Each query part becomes a tuple that says what it is.
vi.mock('firebase/firestore/lite', () => {
  const part =
    (name: string) =>
    (...args: unknown[]) => [name, ...args];
  return {
    getFirestore: part('db'),
    collection: (_db: unknown, path: string) => ['collection', path],
    query: (...parts: unknown[]) => parts,
    where: part('where'),
    orderBy: part('orderBy'),
    limit: part('limit'),
    startAfter: part('startAfter'),
    getDocs,
  };
});

const CONFIG = {
  VITE_FIREBASE_API_KEY: 'key',
  VITE_FIREBASE_AUTH_DOMAIN: 'demo-blog.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'demo-blog',
  VITE_FIREBASE_STORAGE_BUCKET: 'demo-blog.appspot.com',
  VITE_FIREBASE_APP_ID: '1:2:web:3',
};

const configure = (values: Record<string, string> = CONFIG) => {
  for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value);
};

const timestamp = (iso: string) => ({ toDate: () => new Date(iso) });

const stored = (slug = 'hello-world') => ({
  title: 'Hello, world',
  slug,
  excerpt: 'A first post.',
  seoTitle: '',
  seoDescription: '',
  cover: null,
  tags: ['travel'],
  lang: 'en',
  content: { type: 'doc', content: [] },
  status: 'published',
  readingMinutes: 1,
  createdAt: timestamp('2026-01-01T00:00:00.000Z'),
  updatedAt: timestamp('2026-01-02T00:00:00.000Z'),
  publishedAt: timestamp('2026-01-03T00:00:00.000Z'),
});

const snapshot = (count: number) => ({
  docs: Array.from({ length: count }, (_, i) => ({
    id: `id${i}`,
    data: () => stored(`post-${i}`),
  })),
});

const lastQuery = () => getDocs.mock.lastCall?.[0] as unknown[];

beforeEach(() => {
  configure();
  getDocs.mockResolvedValue(snapshot(0));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('the Firebase app', () => {
  // A fresh module each time: the app is made once and kept.
  const load = () => {
    vi.resetModules();
    return import('@/plugins/firebase');
  };

  it('is made once, from the build variables', async () => {
    const { blogConfigured, firebaseApp } = await load();
    expect(blogConfigured()).toBe(true);
    expect(initializeApp).not.toHaveBeenCalled();
    expect(firebaseApp()).toBe(app);
    expect(firebaseApp()).toBe(app);
    expect(initializeApp).toHaveBeenCalledExactlyOnceWith({
      apiKey: 'key',
      authDomain: 'demo-blog.firebaseapp.com',
      projectId: 'demo-blog',
      storageBucket: 'demo-blog.appspot.com',
      appId: '1:2:web:3',
    });
  });

  it.each(Object.keys(CONFIG))('is not made without %s', async (key) => {
    vi.stubEnv(key, '');
    const { blogConfigured, firebaseApp } = await load();
    expect(blogConfigured()).toBe(false);
    expect(() => firebaseApp()).toThrow('blog-not-configured');
    expect(initializeApp).not.toHaveBeenCalled();
  });
});

describe('toPost', () => {
  it('turns the timestamps into dates', () => {
    const post = toPost('id1', stored());
    expect(post.id).toBe('id1');
    expect(post.slug).toBe('hello-world');
    expect(post.createdAt).toEqual(new Date('2026-01-01T00:00:00.000Z'));
    expect(post.updatedAt).toEqual(new Date('2026-01-02T00:00:00.000Z'));
    expect(post.publishedAt).toEqual(new Date('2026-01-03T00:00:00.000Z'));
  });

  it('keeps a missing publication date', () => {
    expect(toPost('id1', { ...stored(), publishedAt: null }).publishedAt).toBe(
      null,
    );
  });

  it('keeps no field the post type does not have', () => {
    const post = toPost('id1', { ...stored(), secret: 'x' });
    expect(post).not.toHaveProperty('secret');
  });
});

describe('listPublished', () => {
  it('asks for the newest published posts, a page at a time', async () => {
    await listPublished();
    expect(lastQuery()).toEqual([
      ['collection', 'posts'],
      ['where', 'status', '==', 'published'],
      ['orderBy', 'publishedAt', 'desc'],
      ['limit', 10],
    ]);
  });

  it('has no cursor when fewer than a page come back', async () => {
    getDocs.mockResolvedValue(snapshot(PAGE_SIZE - 1));
    const page = await listPublished();
    expect(page.posts.map((post) => post.slug)).toContain('post-8');
    expect(page.posts).toHaveLength(9);
    expect(page.cursor).toBeNull();
  });

  it('points the cursor at the last post of a full page', async () => {
    const full = snapshot(PAGE_SIZE);
    getDocs.mockResolvedValue(full);
    expect((await listPublished()).cursor).toBe(full.docs.at(-1));
  });

  it('filters by a tag', async () => {
    await listPublished({ tag: 'travel' });
    expect(lastQuery()).toContainEqual([
      'where',
      'tags',
      'array-contains',
      'travel',
    ]);
    expect(lastQuery()).toContainEqual(['where', 'status', '==', 'published']);
  });

  it('continues after a cursor', async () => {
    const after = { id: 'id9' } as PostCursor;
    await listPublished({ after });
    expect(lastQuery()).toContainEqual(['startAfter', after]);
  });
});

describe('getPublishedBySlug', () => {
  it('asks for one published post with that slug', async () => {
    getDocs.mockResolvedValue(snapshot(1));
    const post = await getPublishedBySlug('hello-world');
    expect(post?.id).toBe('id0');
    expect(lastQuery()).toEqual([
      ['collection', 'posts'],
      ['where', 'status', '==', 'published'],
      ['where', 'slug', '==', 'hello-world'],
      ['limit', 1],
    ]);
  });

  it('gives null when nothing matches', async () => {
    await expect(getPublishedBySlug('hello-world')).resolves.toBeNull();
    expect(getDocs).toHaveBeenCalledOnce();
  });
});
