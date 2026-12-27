import { FirebaseError } from 'firebase/app';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive } from 'vue';

import {
  deletePost,
  getPost,
  listAll,
  newPostId,
  publishPost,
  savePost,
  slugTaken,
  SlugTakenError,
  unpublishPost,
  uploadImage,
  validateDraft,
  type PostDraft,
} from '@/util/postsManager';

const NOW = 'serverTimestamp()';

const store = vi.hoisted(() => ({
  getDocFromServer: vi.fn(),
  getDocsFromServer: vi.fn(),
}));
const tx = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));
const commit = vi.hoisted(() => vi.fn());
const files = vi.hoisted(() => ({
  listAll: vi.fn(),
  deleteObject: vi.fn(),
  uploadBytes: vi.fn(),
  getDownloadURL: vi.fn(),
}));

vi.mock('@/plugins/firebase', () => ({ firebaseApp: () => ({ name: 'app' }) }));
// Each query part becomes a tuple that says what it is, and a document its path.
vi.mock('firebase/firestore', () => ({
  ...store,
  getFirestore: () => 'db',
  collection: (_db: unknown, path: string) => ({ collection: path }),
  doc: (parent: { collection: string }, id = 'newId') => ({
    id,
    path: `${parent.collection}/${id}`,
  }),
  query: (...parts: unknown[]) => parts,
  where: (...args: unknown[]) => ['where', ...args],
  orderBy: (...args: unknown[]) => ['orderBy', ...args],
  limit: (...args: unknown[]) => ['limit', ...args],
  serverTimestamp: () => 'serverTimestamp()',
  runTransaction: async (
    _db: unknown,
    update: (transaction: typeof tx) => Promise<unknown>,
  ) => {
    const result = await update(tx);
    await commit();
    return result;
  },
}));
vi.mock('firebase/storage', () => ({
  ...files,
  getStorage: () => 'storage',
  ref: (_storage: unknown, path: string) => ({ fullPath: path }),
}));

const timestamp = (iso: string) => ({ toDate: () => new Date(iso) });

const cover = () => ({
  url: 'https://example.com/a.webp',
  path: 'blog/id1/a.webp',
  alt: 'A beach',
  width: 2000,
  height: 1500,
});

const draft = (over: Partial<PostDraft> = {}): PostDraft => ({
  id: 'id1',
  title: 'My Trip to Goa',
  slug: 'my-trip-to-goa',
  excerpt: 'Three days by the sea.',
  seoTitle: 'Goa in 3 days',
  seoDescription: 'What to see in Goa.',
  cover: cover(),
  tags: ['travel', 'goa'],
  lang: 'en',
  content: {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'word '.repeat(201) }],
      },
    ],
  },
  ...over,
});

const stored = (over: object = {}) => ({
  ...draft(),
  status: 'draft',
  readingMinutes: 2,
  createdAt: timestamp('2026-01-01T00:00:00.000Z'),
  updatedAt: timestamp('2026-01-02T00:00:00.000Z'),
  publishedAt: null,
  ...over,
});

const snapshot = (data: object | null, id = 'id1') => ({
  id,
  exists: () => data !== null,
  data: () => data ?? undefined,
});

const failure = (code: string) => new FirebaseError(code, `${code}: A beach`);

const consoleError = vi.spyOn(console, 'error');

beforeEach(() => {
  consoleError.mockImplementation(() => {});
  store.getDocsFromServer.mockResolvedValue({ docs: [] });
  store.getDocFromServer.mockResolvedValue(snapshot(null));
  tx.get.mockResolvedValue(snapshot(null));
  files.listAll.mockResolvedValue({ items: [] });
  files.deleteObject.mockResolvedValue(undefined);
  files.uploadBytes.mockResolvedValue({});
  files.getDownloadURL.mockResolvedValue('https://example.com/new.webp');
});

afterEach(() => vi.resetAllMocks());

describe('validateDraft', () => {
  it('accepts a valid draft, with or without its optional fields', () => {
    expect(validateDraft(draft())).toEqual([]);
    expect(
      validateDraft(
        draft({ seoTitle: '', seoDescription: '', cover: null, tags: [] }),
      ),
    ).toEqual([]);
  });

  it('accepts every field at its limit', () => {
    expect(
      validateDraft(
        draft({
          title: 'a'.repeat(200),
          slug: 'a'.repeat(100),
          excerpt: 'a'.repeat(300),
          seoTitle: 'a'.repeat(70),
          seoDescription: 'a'.repeat(160),
          cover: { ...cover(), alt: 'a'.repeat(200) },
          tags: Array.from({ length: 10 }, () => 'a'.repeat(30)),
        }),
      ),
    ).toEqual([]);
  });

  it.each<[string, Partial<PostDraft>, object]>([
    ['no title', { title: '' }, { field: 'title', key: 'required' }],
    ['a blank title', { title: '  ' }, { field: 'title', key: 'required' }],
    [
      'a long title',
      { title: 'a'.repeat(201) },
      { field: 'title', key: 'too-long', max: 200 },
    ],
    ['no excerpt', { excerpt: '' }, { field: 'excerpt', key: 'required' }],
    [
      'a long excerpt',
      { excerpt: 'a'.repeat(301) },
      { field: 'excerpt', key: 'too-long', max: 300 },
    ],
    ['no slug', { slug: '' }, { field: 'slug', key: 'required' }],
    ['a reserved slug', { slug: 'manage' }, { field: 'slug', key: 'bad-slug' }],
    ['a malformed slug', { slug: 'A b' }, { field: 'slug', key: 'bad-slug' }],
    [
      'a long slug',
      { slug: 'a'.repeat(101) },
      { field: 'slug', key: 'too-long', max: 100 },
    ],
    [
      'a cover with no description',
      { cover: { ...cover(), alt: '' } },
      { field: 'coverAlt', key: 'required' },
    ],
    [
      'a long cover description',
      { cover: { ...cover(), alt: 'a'.repeat(201) } },
      { field: 'coverAlt', key: 'too-long', max: 200 },
    ],
    ['a bad tag', { tags: ['Trip!'] }, { field: 'tags', key: 'bad-tag' }],
    [
      'too many tags',
      { tags: Array.from({ length: 11 }, (_, i) => `tag-${i}`) },
      { field: 'tags', key: 'too-many-tags', max: 10 },
    ],
    [
      'a long SEO title',
      { seoTitle: 'a'.repeat(71) },
      { field: 'seoTitle', key: 'too-long', max: 70 },
    ],
    [
      'a long SEO description',
      { seoDescription: 'a'.repeat(161) },
      { field: 'seoDescription', key: 'too-long', max: 160 },
    ],
  ])('refuses %s', (_, over, error) => {
    expect(validateDraft(draft(over))).toEqual([error]);
  });

  it('reports every field that is wrong', () => {
    const errors = validateDraft(draft({ title: '', excerpt: '', slug: '-' }));
    expect(errors.map((error) => error.field)).toEqual([
      'title',
      'slug',
      'excerpt',
    ]);
  });
});

describe('reading', () => {
  it('makes an id without writing anything', () => {
    expect(newPostId()).toBe('newId');
    expect(commit).not.toHaveBeenCalled();
  });

  it('lists every post, the last changed first', async () => {
    store.getDocsFromServer.mockResolvedValue({
      docs: [
        snapshot(stored(), 'id2'),
        snapshot(stored({ status: 'published' }), 'id1'),
      ],
    });
    const posts = await listAll();
    expect(posts.map((post) => [post.id, post.status])).toEqual([
      ['id2', 'draft'],
      ['id1', 'published'],
    ]);
    expect(store.getDocsFromServer).toHaveBeenCalledExactlyOnceWith([
      { collection: 'posts' },
      ['orderBy', 'updatedAt', 'desc'],
    ]);
  });

  it('gets a post by its id', async () => {
    store.getDocFromServer.mockResolvedValue(snapshot(stored()));
    const post = await getPost('id1');
    expect(post).toMatchObject({ id: 'id1', title: 'My Trip to Goa' });
    expect(post?.createdAt).toEqual(new Date('2026-01-01T00:00:00.000Z'));
    expect(store.getDocFromServer.mock.lastCall?.[0]).toMatchObject({
      path: 'posts/id1',
    });
  });

  it('gives null for an id with no post', async () => {
    await expect(getPost('id1')).resolves.toBeNull();
    expect(store.getDocFromServer).toHaveBeenCalledOnce();
  });

  it('passes a failed read on', async () => {
    store.getDocFromServer.mockRejectedValue(failure('permission-denied'));
    await expect(getPost('id1')).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });
});

describe('slugTaken', () => {
  const found = (...ids: string[]) =>
    store.getDocsFromServer.mockResolvedValue({
      docs: ids.map((id) => snapshot(stored(), id)),
    });

  it('is false when only the post itself has the slug', async () => {
    found('id1');
    await expect(slugTaken('a', 'id1')).resolves.toBe(false);
    expect(store.getDocsFromServer.mock.lastCall?.[0]).toContainEqual([
      'where',
      'slug',
      '==',
      'a',
    ]);
  });

  it('is true when another post has it, drafts included', async () => {
    found('id2');
    await expect(slugTaken('a', 'id1')).resolves.toBe(true);
    found('id1', 'id2');
    await expect(slugTaken('a', 'id1')).resolves.toBe(true);
  });
});

describe('savePost', () => {
  const written = {
    title: 'My Trip to Goa',
    slug: 'my-trip-to-goa',
    excerpt: 'Three days by the sea.',
    seoTitle: 'Goa in 3 days',
    seoDescription: 'What to see in Goa.',
    cover: cover(),
    tags: ['travel', 'goa'],
    lang: 'en',
    content: draft().content,
    readingMinutes: 2,
    updatedAt: NOW,
  };

  it('creates a draft with exactly the fields of a post', async () => {
    await savePost(draft());
    expect(tx.set).toHaveBeenCalledExactlyOnceWith(
      { id: 'id1', path: 'posts/id1' },
      { ...written, status: 'draft', publishedAt: null, createdAt: NOW },
    );
    expect(tx.update).not.toHaveBeenCalled();
    expect(commit).toHaveBeenCalledOnce();
  });

  it('updates a post without its creation, status or publication', async () => {
    tx.get.mockResolvedValue(snapshot(stored({ status: 'published' })));
    await savePost(draft());
    expect(tx.update).toHaveBeenCalledOnce();
    const [ref, fields] = tx.update.mock.lastCall as unknown[];
    expect(ref).toMatchObject({ path: 'posts/id1' });
    expect(fields).toStrictEqual(written);
    expect(tx.set).not.toHaveBeenCalled();
  });

  it('writes plain values, with nothing undefined and no extra field', async () => {
    const messy = reactive({
      ...draft({
        cover: { ...cover(), file: 'photo.jpg' } as PostDraft['cover'],
        content: {
          type: 'doc',
          attrs: { note: undefined },
          content: undefined,
        },
      }),
      saving: true,
    });
    await savePost(messy as PostDraft);
    const fields = tx.set.mock.lastCall?.[1] as Record<string, unknown>;
    expect(fields).not.toHaveProperty('saving');
    expect(fields).not.toHaveProperty('id');
    expect(fields.cover).toStrictEqual(cover());
    expect(fields.content).toStrictEqual({ type: 'doc', attrs: {} });
    expect(() => structuredClone(fields)).not.toThrow();
  });

  it('writes nothing when another post has the slug', async () => {
    store.getDocsFromServer.mockResolvedValue({
      docs: [snapshot(stored(), 'id2')],
    });
    await expect(savePost(draft())).rejects.toBeInstanceOf(SlugTakenError);
    expect(tx.set).not.toHaveBeenCalled();
    expect(tx.update).not.toHaveBeenCalled();
    expect(commit).not.toHaveBeenCalled();
  });

  it('rejects when the write is refused', async () => {
    commit.mockRejectedValue(failure('permission-denied'));
    await expect(savePost(draft())).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });
});

describe('publishing', () => {
  it('dates the first publish', async () => {
    tx.get.mockResolvedValue(snapshot(stored()));
    await publishPost('id1');
    expect(tx.update).toHaveBeenCalledExactlyOnceWith(
      { id: 'id1', path: 'posts/id1' },
      { status: 'published', updatedAt: NOW, publishedAt: NOW },
    );
  });

  it('keeps the date after that', async () => {
    tx.get.mockResolvedValue(
      snapshot(stored({ publishedAt: timestamp('2026-01-03T00:00:00.000Z') })),
    );
    await publishPost('id1');
    expect(tx.update.mock.lastCall?.[1]).toStrictEqual({
      status: 'published',
      updatedAt: NOW,
    });
  });

  it('unpublishes without touching the date', async () => {
    await unpublishPost('id1');
    expect(tx.update).toHaveBeenCalledExactlyOnceWith(
      { id: 'id1', path: 'posts/id1' },
      { status: 'draft', updatedAt: NOW },
    );
    expect(commit).toHaveBeenCalledOnce();
  });
});

describe('deletePost', () => {
  const images = (...names: string[]) =>
    files.listAll.mockResolvedValue({
      items: names.map((name) => ({ fullPath: `blog/id1/${name}` })),
    });

  it('deletes the post, then every image', async () => {
    images('a.webp', 'b.webp');
    await expect(deletePost('id1')).resolves.toEqual({ imagesLeft: false });
    expect(tx.delete.mock.lastCall?.[0]).toMatchObject({ path: 'posts/id1' });
    expect(files.listAll).toHaveBeenCalledExactlyOnceWith({
      fullPath: 'blog/id1',
    });
    expect(commit.mock.invocationCallOrder[0]).toBeLessThan(
      files.listAll.mock.invocationCallOrder[0]!,
    );
    expect(
      files.deleteObject.mock.calls.map(
        ([image]) => (image as { fullPath: string }).fullPath,
      ),
    ).toEqual(['blog/id1/a.webp', 'blog/id1/b.webp']);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('says when an image is left, and still deletes the others', async () => {
    images('a.webp', 'b.webp', 'c.webp');
    files.deleteObject
      .mockRejectedValueOnce(failure('storage/retry-limit-exceeded'))
      .mockRejectedValueOnce(failure('storage/retry-limit-exceeded'));
    await expect(deletePost('id1')).resolves.toEqual({ imagesLeft: true });
    expect(files.deleteObject).toHaveBeenCalledTimes(3);
    expect(consoleError).toHaveBeenCalledOnce();
    expect(consoleError.mock.lastCall).toContain(
      'storage/retry-limit-exceeded',
    );
    expect(JSON.stringify(consoleError.mock.lastCall)).not.toContain('beach');
  });

  it('says images may be left when they cannot be listed', async () => {
    files.listAll.mockRejectedValue(failure('storage/unauthorized'));
    await expect(deletePost('id1')).resolves.toEqual({ imagesLeft: true });
    expect(consoleError).toHaveBeenCalledOnce();
    expect(consoleError.mock.lastCall).toContain('storage/unauthorized');
  });

  it('deletes no image when the post cannot be deleted', async () => {
    images('a.webp');
    commit.mockRejectedValue(failure('permission-denied'));
    await expect(deletePost('id1')).rejects.toMatchObject({
      code: 'permission-denied',
    });
    expect(files.listAll).not.toHaveBeenCalled();
    expect(files.deleteObject).not.toHaveBeenCalled();
  });
});

describe('uploadImage', () => {
  const image = new Blob(['webp'], { type: 'image/webp' });

  it('uploads under the post, with a name of its own', async () => {
    const { url, path } = await uploadImage('id1', image);
    expect(path).toMatch(/^blog\/id1\/[A-Za-z0-9_-]+\.webp$/);
    expect(url).toBe('https://example.com/new.webp');
    expect(files.getDownloadURL).toHaveBeenCalledWith({ fullPath: path });
    expect((await uploadImage('id1', image)).path).not.toBe(path);
  });

  it.each([
    ['image/webp', /^blog\/id1\/[A-Za-z0-9_-]+\.webp$/],
    ['image/jpeg', /^blog\/id1\/[A-Za-z0-9_-]+\.jpg$/],
  ])('names and labels %s as what it is', async (type, name) => {
    const file = new Blob(['image'], { type });
    const { path } = await uploadImage('id1', file);
    expect(path).toMatch(name);
    expect(files.uploadBytes).toHaveBeenCalledExactlyOnceWith(
      { fullPath: path },
      file,
      { contentType: type },
    );
  });

  it.each(['image/png', 'image/svg+xml', 'constructor', ''])(
    'refuses the type "%s" before any request',
    async (type) => {
      const file = new Blob(['image'], { type });
      await expect(uploadImage('id1', file)).rejects.toThrow('bad-image-type');
      expect(files.uploadBytes).not.toHaveBeenCalled();
      expect(files.getDownloadURL).not.toHaveBeenCalled();
    },
  );

  it('rejects when the upload fails', async () => {
    files.uploadBytes.mockRejectedValue(failure('storage/unauthorized'));
    await expect(uploadImage('id1', image)).rejects.toMatchObject({
      code: 'storage/unauthorized',
    });
  });
});

// The id comes from the address, where %2F becomes a slash.
describe.each(['a/b', 'a/b/c', '..', ''])('the id "%s"', (id) => {
  it('reaches neither Firestore nor Storage', async () => {
    const calls = [
      getPost(id),
      savePost(draft({ id })),
      publishPost(id),
      unpublishPost(id),
      deletePost(id),
      uploadImage(id, new Blob()),
    ];
    for (const result of await Promise.allSettled(calls)) {
      expect(result).toMatchObject({
        status: 'rejected',
        reason: { message: 'bad-post-id' },
      });
    }
    expect(store.getDocFromServer).not.toHaveBeenCalled();
    expect(commit).not.toHaveBeenCalled();
    expect(files.listAll).not.toHaveBeenCalled();
    expect(files.uploadBytes).not.toHaveBeenCalled();
  });
});
