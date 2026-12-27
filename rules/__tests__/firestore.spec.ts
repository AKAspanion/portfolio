import { readFileSync } from 'node:fs';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  Timestamp,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const OWNER_EMAIL = 'panditankit1995@gmail.com';

interface Token {
  email?: string;
  verified?: boolean;
  provider?: 'google.com' | 'password';
}

type Fields = Record<string, unknown>;

let env: RulesTestEnvironment;

beforeAll(async () => {
  // Every refused request below would be a warning.
  setLogLevel('error');
  env = await initializeTestEnvironment({
    projectId: 'demo-blog',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const signedIn = (
  uid: string,
  { email = OWNER_EMAIL, verified = true, provider = 'google.com' }: Token = {},
) =>
  env
    .authenticatedContext(uid, {
      email,
      email_verified: verified,
      firebase: { sign_in_provider: provider },
    })
    .firestore() as unknown as Firestore;

const owner = () => signedIn('owner');
const other = () => signedIn('other', { email: 'someone@gmail.com' });
const anonymous = () =>
  env.unauthenticatedContext().firestore() as unknown as Firestore;

/** Everyone who isn't the owner. */
const strangers: [string, () => Firestore][] = [
  ['an anonymous visitor', anonymous],
  ['another Google account', other],
  [
    "the owner's address, not verified",
    () => signedIn('unverified', { verified: false }),
  ],
  [
    "the owner's address with a password",
    () => signedIn('password', { provider: 'password' }),
  ],
];

const cover = {
  url: 'https://firebasestorage.googleapis.com/v0/b/demo/o/a.webp',
  path: 'blog/p1/a.webp',
  alt: 'A beach',
  width: 1200,
  height: 800,
};

/** A valid new draft, with some fields changed. */
const draft = (changes: Fields = {}): Fields => ({
  title: 'Goa trip',
  slug: 'goa-trip',
  excerpt: 'Three days by the sea.',
  seoTitle: '',
  seoDescription: '',
  cover: null,
  tags: ['travel'],
  lang: 'en',
  content: { type: 'doc', content: [] },
  status: 'draft',
  readingMinutes: 1,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  publishedAt: null,
  ...changes,
});

const EARLIER = Timestamp.fromDate(new Date('2026-01-01T00:00:00Z'));
const LATER = Timestamp.fromDate(new Date('2026-01-02T00:00:00Z'));

/** Stores a post past the rules, dated in the past. */
async function store(id: string, changes: Fields = {}) {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore() as unknown as Firestore;
    await setDoc(
      doc(db, 'posts', id),
      draft({ createdAt: EARLIER, updatedAt: EARLIER, ...changes }),
    );
  });
}
const storePublished = (id: string, changes: Fields = {}) =>
  store(id, { status: 'published', publishedAt: EARLIER, ...changes });

const create = (db: Firestore, changes: Fields = {}, id = 'p1') =>
  setDoc(doc(db, 'posts', id), draft(changes));
/** Updates p1 as the manager does, always moving updatedAt. */
const update = (db: Firestore, changes: Fields) =>
  updateDoc(doc(db, 'posts', 'p1'), {
    updatedAt: serverTimestamp(),
    ...changes,
  });

describe('reading posts', () => {
  beforeEach(async () => {
    await store('draft');
    await storePublished('published', { slug: 'other-post' });
  });

  it.each(strangers)('lets %s read published posts only', async (_, db) => {
    const posts = collection(db(), 'posts');
    await assertSucceeds(getDoc(doc(posts, 'published')));
    await assertFails(getDoc(doc(posts, 'draft')));

    const published = await assertSucceeds(
      getDocs(query(posts, where('status', '==', 'published'))),
    );
    expect(published.docs.map((post) => post.id)).toEqual(['published']);
    await assertFails(getDocs(posts));
    await assertFails(getDocs(query(posts, where('slug', '==', 'goa-trip'))));
  });

  it('lets the owner read every post', async () => {
    const posts = collection(owner(), 'posts');
    await assertSucceeds(getDoc(doc(posts, 'published')));
    await assertSucceeds(getDoc(doc(posts, 'draft')));
    expect((await assertSucceeds(getDocs(posts))).size).toBe(2);
  });

  // The editor opens a new post's id before anything is saved there.
  it('lets only the owner look up a post that is not there', async () => {
    await assertSucceeds(getDoc(doc(owner(), 'posts/new')));
    await assertFails(getDoc(doc(other(), 'posts/new')));
  });
});

describe('writing as anyone but the owner', () => {
  it.each(strangers)('is refused to %s', async (_, db) => {
    await store('p1');
    await assertFails(create(db(), {}, 'p2'));
    await assertFails(update(db(), { title: 'Mine' }));
    await assertFails(deleteDoc(doc(db(), 'posts/p1')));
  });
});

describe('creating a post as the owner', () => {
  it('allows a draft', async () => {
    await assertSucceeds(create(owner()));
  });

  it('allows a post published at once', async () => {
    await assertSucceeds(
      create(owner(), { status: 'published', publishedAt: serverTimestamp() }),
    );
  });

  it('allows a JPEG cover', async () => {
    await assertSucceeds(
      create(owner(), { cover: { ...cover, path: 'blog/p1/a.jpg' } }),
    );
  });

  it('allows every field at its limits', async () => {
    await assertSucceeds(
      create(owner(), {
        title: 'a'.repeat(200),
        slug: 'a'.repeat(100),
        excerpt: 'a'.repeat(300),
        seoTitle: 'a'.repeat(70),
        seoDescription: 'a'.repeat(160),
        cover: { ...cover, alt: 'a'.repeat(200), width: 10000, height: 1 },
        tags: Array.from({ length: 10 }, (_, i) => `${i}`.repeat(30)),
        lang: 'hi',
      }),
    );
    await assertSucceeds(create(owner(), { tags: [] }, 'p2'));
  });

  const bad: [string, Fields][] = [
    ['an extra key', { secret: 'x' }],
    ['an empty title', { title: '' }],
    ['a title of 201 characters', { title: 'a'.repeat(201) }],
    ['a title that is not text', { title: 7 }],
    ['the reserved slug', { slug: 'manage' }],
    ['a slug with capitals', { slug: 'Bad-Slug' }],
    ['a slug with a line after it', { slug: 'goa\n' }],
    ['a slug of 101 characters', { slug: 'a'.repeat(101) }],
    ['an empty excerpt', { excerpt: '' }],
    ['an excerpt of 301 characters', { excerpt: 'a'.repeat(301) }],
    ['an SEO title of 71 characters', { seoTitle: 'a'.repeat(71) }],
    ['an SEO title that is null', { seoTitle: null }],
    [
      'an SEO description of 161 characters',
      { seoDescription: 'a'.repeat(161) },
    ],
    ['11 tags', { tags: Array.from({ length: 11 }, (_, i) => `tag${i}`) }],
    ['tags that are not a list', { tags: 'travel' }],
    ['an empty tag', { tags: [''] }],
    ['a tag with capitals', { tags: ['ok', 'Travel'] }],
    ['a tag of 31 characters', { tags: ['a'.repeat(31)] }],
    [
      'a tag that is not text, in the last place',
      { tags: [...'abcdefghi', 1] },
    ],
    ['another language', { lang: 'fr' }],
    ['another status', { status: 'archived' }],
    ['no reading time', { readingMinutes: 0 }],
    ['a reading time that is not whole', { readingMinutes: 1.5 }],
    ['content that is not a document', { content: { type: 'text' } }],
    ['content that is text', { content: '<p>Hi</p>' }],
    ['a cover without https', { cover: { ...cover, url: 'http://a.in/b' } }],
    [
      "a cover in another post's folder",
      { cover: { ...cover, path: 'blog/p2/a.webp' } },
    ],
    [
      'a cover outside the blog',
      { cover: { ...cover, path: 'other/p1/a.webp' } },
    ],
    ['a cover with no file', { cover: { ...cover, path: 'blog/p1/' } }],
    ['a cover without alt text', { cover: { ...cover, alt: '' } }],
    [
      'cover alt text of 201 characters',
      { cover: { ...cover, alt: 'a'.repeat(201) } },
    ],
    ['a cover of no width', { cover: { ...cover, width: 0 } }],
    ['a cover 10001 wide', { cover: { ...cover, width: 10001 } }],
    ['a cover of no height', { cover: { ...cover, height: 0 } }],
    ['a cover 10001 high', { cover: { ...cover, height: 10001 } }],
    ['a cover with an extra key', { cover: { ...cover, note: 'x' } }],
    ['a cover with no size', { cover: { url: cover.url, path: cover.path } }],
    ['another creation time', { createdAt: EARLIER }],
    ['another update time', { updatedAt: EARLIER }],
    ['another publication time', { status: 'published', publishedAt: EARLIER }],
    ['a published post with no date', { status: 'published' }],
    ['a draft with a publication date', { publishedAt: serverTimestamp() }],
  ];
  it.each(bad)('refuses %s', async (_, changes) => {
    await assertFails(create(owner(), changes));
  });

  it.each(Object.keys(draft()))('refuses a post without %s', async (key) => {
    const post = draft();
    delete post[key];
    await assertFails(setDoc(doc(owner(), 'posts/p1'), post));
  });
});

describe('updating a draft as the owner', () => {
  beforeEach(() => store('p1'));

  it('allows new values, the slug included', async () => {
    await assertSucceeds(
      update(owner(), { title: 'Goa again', slug: 'goa-again', cover }),
    );
  });

  it('allows the first publish, dated now', async () => {
    await assertSucceeds(
      update(owner(), { status: 'published', publishedAt: serverTimestamp() }),
    );
  });

  it.each<[string, Fields]>([
    ['a changed creation time', { createdAt: LATER }],
    ['an update time that is not now', { updatedAt: LATER }],
    ['a bad field', { title: '' }],
    ['an extra key', { secret: 'x' }],
    [
      'a first publish dated otherwise',
      { status: 'published', publishedAt: EARLIER },
    ],
    ['a publish with no date', { status: 'published' }],
    ['a publication date on a draft', { publishedAt: serverTimestamp() }],
  ])('refuses %s', async (_, changes) => {
    await assertFails(update(owner(), changes));
  });
});

describe('updating a post published before, as the owner', () => {
  beforeEach(() => storePublished('p1'));

  it('allows unpublishing and publishing again, keeping the date', async () => {
    await assertSucceeds(update(owner(), { status: 'draft' }));
    // The slug stays locked while the post is a draft again.
    await assertFails(update(owner(), { slug: 'goa-again' }));
    await assertSucceeds(
      update(owner(), { status: 'published', title: 'Goa again' }),
    );
  });

  it.each<[string, Fields]>([
    ['a new slug', { slug: 'goa-again' }],
    ['a new publication date', { publishedAt: serverTimestamp() }],
    ['a removed publication date', { status: 'draft', publishedAt: null }],
  ])('refuses %s', async (_, changes) => {
    await assertFails(update(owner(), changes));
  });
});

it('lets the owner delete a post', async () => {
  await store('p1');
  await assertSucceeds(deleteDoc(doc(owner(), 'posts/p1')));
});

it('refuses everything outside posts, the owner included', async () => {
  for (const path of ['notes/n1', 'posts/p1/versions/v1']) {
    await assertFails(getDoc(doc(owner(), path)));
    await assertFails(setDoc(doc(owner(), path), { a: 1 }));
  }
});
