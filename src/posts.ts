import type { JSONContent } from '@tiptap/vue-3';
import {
  collection,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore/lite';

import { firebaseApp } from '@/plugins/firebase';
import { MAX_SLUG_LENGTH } from '@/util/slug';

export type PostStatus = 'draft' | 'published';
export type PostLang = 'en' | 'hi';

export interface PostCover {
  url: string;
  path: string;
  alt: string;
  width: number;
  height: number;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  /** '' means the title. */
  seoTitle: string;
  /** '' means the excerpt. */
  seoDescription: string;
  cover: PostCover | null;
  tags: string[];
  lang: PostLang;
  content: JSONContent;
  status: PostStatus;
  readingMinutes: number;
  createdAt: Date;
  updatedAt: Date;
  /** null until the first publish. */
  publishedAt: Date | null;
}

export const PAGE_SIZE = 10;

/** The most characters of each field, and the most tags. firestore.rules checks the same. */
export const POST_LIMITS = {
  title: 200,
  excerpt: 300,
  seoTitle: 70,
  seoDescription: 160,
  alt: 200,
  slug: MAX_SLUG_LENGTH,
  tags: 10,
  tag: 30,
} as const;

/** Where the next page starts. */
export type PostCursor = QueryDocumentSnapshot;

export interface PostPage {
  posts: Post[];
  /** null when there are no more. */
  cursor: PostCursor | null;
}

interface Stored extends Omit<
  Post,
  'id' | 'createdAt' | 'updatedAt' | 'publishedAt'
> {
  createdAt: { toDate(): Date };
  updatedAt: { toDate(): Date };
  publishedAt: { toDate(): Date } | null;
}

/** A stored document as a post, from the browser's SDKs or the function's. */
export function toPost(id: string, data: DocumentData): Post {
  // firestore.rules lets no document of another shape in.
  const stored = data as Stored;
  return {
    id,
    title: stored.title,
    slug: stored.slug,
    excerpt: stored.excerpt,
    seoTitle: stored.seoTitle,
    seoDescription: stored.seoDescription,
    cover: stored.cover,
    tags: stored.tags,
    lang: stored.lang,
    content: stored.content,
    status: stored.status,
    readingMinutes: stored.readingMinutes,
    createdAt: stored.createdAt.toDate(),
    updatedAt: stored.updatedAt.toDate(),
    publishedAt: stored.publishedAt?.toDate() ?? null,
  };
}

/** The published posts that match. The rules refuse a query that could return a draft. */
async function published(...constraints: QueryConstraint[]) {
  const posts = collection(getFirestore(firebaseApp()), 'posts');
  const snapshot = await getDocs(
    query(posts, where('status', '==', 'published'), ...constraints),
  );
  return snapshot.docs;
}

/** A page of published posts, newest first. */
export async function listPublished(
  opts: { tag?: string; after?: PostCursor } = {},
): Promise<PostPage> {
  const docs = await published(
    ...(opts.tag ? [where('tags', 'array-contains', opts.tag)] : []),
    orderBy('publishedAt', 'desc'),
    ...(opts.after ? [startAfter(opts.after)] : []),
    limit(PAGE_SIZE),
  );
  return {
    posts: docs.map((doc) => toPost(doc.id, doc.data())),
    cursor: docs.length < PAGE_SIZE ? null : (docs.at(-1) ?? null),
  };
}

export async function getPublishedBySlug(slug: string): Promise<Post | null> {
  const [doc] = await published(where('slug', '==', slug), limit(1));
  return doc ? toPost(doc.id, doc.data()) : null;
}
