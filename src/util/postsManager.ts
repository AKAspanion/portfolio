// The owner's reads and writes. A function that rejects leaves its failure to
// the caller to log.
import type { JSONContent } from '@tiptap/vue-3';
import { FirebaseError } from 'firebase/app';
import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  getFirestore,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type Transaction,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  getStorage,
  listAll as listFiles,
  ref,
  uploadBytes,
} from 'firebase/storage';

import { firebaseApp } from '@/plugins/firebase';
import {
  POST_LIMITS,
  toPost,
  type Post,
  type PostCover,
  type PostLang,
} from '@/posts';
import { readingMinutes } from '@/util/readingTime';
import { isValidSlug, TAG_PATTERN } from '@/util/slug';

export interface PostDraft {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  cover: PostCover | null;
  tags: string[];
  lang: PostLang;
  content: JSONContent;
}

export type DraftField =
  | 'title'
  | 'slug'
  | 'excerpt'
  | 'seoTitle'
  | 'seoDescription'
  | 'coverAlt'
  | 'tags';

export type DraftError = {
  field: DraftField;
  key: 'required' | 'too-long' | 'bad-slug' | 'bad-tag' | 'too-many-tags';
  max?: number;
};

export class SlugTakenError extends Error {
  constructor() {
    super('slug-taken');
    this.name = 'SlugTakenError';
  }
}

/** What stops the draft from being saved, at most one error a field. */
export function validateDraft(draft: PostDraft): DraftError[] {
  const errors: DraftError[] = [];

  /** Whether the text is there, when it has to be, and short enough. */
  function checkText(
    field: DraftField,
    value: string,
    max: number,
    required = true,
  ): boolean {
    if (required && !value.trim()) errors.push({ field, key: 'required' });
    else if (value.length > max) errors.push({ field, key: 'too-long', max });
    else return true;
    return false;
  }

  checkText('title', draft.title, POST_LIMITS.title);
  if (
    checkText('slug', draft.slug, POST_LIMITS.slug) &&
    !isValidSlug(draft.slug)
  ) {
    errors.push({ field: 'slug', key: 'bad-slug' });
  }
  checkText('excerpt', draft.excerpt, POST_LIMITS.excerpt);
  checkText('seoTitle', draft.seoTitle, POST_LIMITS.seoTitle, false);
  checkText(
    'seoDescription',
    draft.seoDescription,
    POST_LIMITS.seoDescription,
    false,
  );
  if (draft.cover) checkText('coverAlt', draft.cover.alt, POST_LIMITS.alt);
  if (draft.tags.length > POST_LIMITS.tags) {
    errors.push({ field: 'tags', key: 'too-many-tags', max: POST_LIMITS.tags });
  } else if (!draft.tags.every((tag) => TAG_PATTERN.test(tag))) {
    errors.push({ field: 'tags', key: 'bad-tag' });
  }
  return errors;
}

const db = () => getFirestore(firebaseApp());
const posts = () => collection(db(), 'posts');

/** The id, which can come from the address, when it names one post and no path. */
function checkedId(id: string): string {
  if (!/^[\w-]+$/.test(id)) throw new Error('bad-post-id');
  return id;
}

const postRef = (id: string) => doc(posts(), checkedId(id));
const imagesPath = (id: string) => `blog/${checkedId(id)}`;

/**
 * Every write is a transaction, which fails when there is no connection. A
 * plain write would wait for one without ever settling.
 */
const write = (update: (transaction: Transaction) => Promise<void> | void) =>
  runTransaction(db(), async (transaction) => {
    await update(transaction);
  });

/** An id for a new post. Nothing is written. */
export function newPostId(): string {
  return doc(posts()).id;
}

// Reads ask the server, so that no connection is an error and never an empty
// list or a missing post.

/** Every post, drafts included, the last changed first. */
export async function listAll(): Promise<Post[]> {
  const snapshot = await getDocsFromServer(
    query(posts(), orderBy('updatedAt', 'desc')),
  );
  return snapshot.docs.map((post) => toPost(post.id, post.data()));
}

export async function getPost(id: string): Promise<Post | null> {
  const snapshot = await getDocFromServer(postRef(id));
  return snapshot.exists() ? toPost(snapshot.id, snapshot.data()) : null;
}

/** Whether a post other than `exceptId` has the slug. */
export async function slugTaken(
  slug: string,
  exceptId: string,
): Promise<boolean> {
  const snapshot = await getDocsFromServer(
    // Two, because one of them can be the post itself.
    query(posts(), where('slug', '==', slug), limit(2)),
  );
  return snapshot.docs.some((post) => post.id !== exceptId);
}

/** The draft's fields as they are stored: exactly the ones firestore.rules lets in. */
const storedFields = ({ cover, ...draft }: PostDraft) => ({
  title: draft.title,
  slug: draft.slug,
  excerpt: draft.excerpt,
  seoTitle: draft.seoTitle,
  seoDescription: draft.seoDescription,
  cover: cover && {
    url: cover.url,
    path: cover.path,
    alt: cover.alt,
    width: cover.width,
    height: cover.height,
  },
  tags: [...draft.tags],
  lang: draft.lang,
  // Through JSON, because Firestore refuses a field that is undefined.
  content: JSON.parse(JSON.stringify(draft.content)) as JSONContent,
  readingMinutes: readingMinutes(draft.content),
  updatedAt: serverTimestamp(),
});

/**
 * Creates the post as a draft, or updates it and keeps its status. Rejects with
 * SlugTakenError when another post has the slug.
 */
export async function savePost(draft: PostDraft): Promise<void> {
  const post = postRef(draft.id);
  if (await slugTaken(draft.slug, draft.id)) throw new SlugTakenError();
  const fields = storedFields(draft);
  await write(async (transaction) => {
    if ((await transaction.get(post)).exists()) {
      transaction.update(post, fields);
    } else {
      transaction.set(post, {
        ...fields,
        status: 'draft',
        createdAt: serverTimestamp(),
        publishedAt: null,
      });
    }
  });
}

/** Publishes the saved post. Its date is the first publish's. */
export async function publishPost(id: string): Promise<void> {
  const post = postRef(id);
  await write(async (transaction) => {
    const stored = (await transaction.get(post)).data();
    transaction.update(post, {
      status: 'published',
      updatedAt: serverTimestamp(),
      ...(stored?.publishedAt ? {} : { publishedAt: serverTimestamp() }),
    });
  });
}

/** Makes the post a draft again. It keeps its date, which locks its slug. */
export async function unpublishPost(id: string): Promise<void> {
  const post = postRef(id);
  await write((transaction) => {
    transaction.update(post, { status: 'draft', updatedAt: serverTimestamp() });
  });
}

/** Deletes every image of a post, and gives the codes of the failures. */
async function deleteImages(id: string): Promise<string[]> {
  const codeOf = (error: unknown) =>
    error instanceof FirebaseError ? error.code : 'unknown';
  try {
    const { items } = await listFiles(
      ref(getStorage(firebaseApp()), imagesPath(id)),
    );
    const results = await Promise.allSettled(
      items.map((image) => deleteObject(image)),
    );
    return results
      .filter((result) => result.status === 'rejected')
      .map((result) => codeOf(result.reason));
  } catch (error) {
    return [codeOf(error)];
  }
}

/** Deletes the post, then its images. Only the post failing to go rejects. */
export async function deletePost(id: string): Promise<{ imagesLeft: boolean }> {
  const post = postRef(id);
  await write((transaction) => {
    transaction.delete(post);
  });
  const failures = await deleteImages(id);
  if (failures.length) {
    console.error(
      'Could not delete every image of a post',
      [...new Set(failures)].join(', '),
    );
  }
  return { imagesLeft: failures.length > 0 };
}

/** The types resizeImage() gives, and what a file of each is named. */
const EXTENSIONS = new Map([
  ['image/webp', 'webp'],
  ['image/jpeg', 'jpg'],
]);

/** Uploads a WebP or JPEG image to the post's folder, named as what it is. */
export async function uploadImage(
  postId: string,
  file: Blob,
): Promise<{ url: string; path: string }> {
  const folder = imagesPath(postId);
  const extension = EXTENSIONS.get(file.type);
  if (!extension) throw new Error('bad-image-type');
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const image = ref(getStorage(firebaseApp()), path);
  await uploadBytes(image, file, { contentType: file.type });
  return { url: await getDownloadURL(image), path };
}
