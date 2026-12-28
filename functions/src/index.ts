// Answers the blog's public addresses, its feed and the sitemap. firebase.json
// sends them here; the blog manager's addresses never arrive.
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Query } from 'firebase-admin/firestore';
import {
  onRequest,
  type HttpsFunction,
  type Request,
  type Response,
} from 'firebase-functions/v2/https';

import { PAGE_SIZE, toPost, type Post } from '@/posts';
import { isValidSlug } from '@/util/slug';

import { FEED_LIMIT, rssXml } from './feed';
import {
  fallbackPage,
  FIRESTORE_TIMEOUT_MS,
  listPage,
  notFoundPage,
  postPage,
} from './pages';
import { createShellCache, errorCode, withDeadline } from './shell';
import { sitemapXml } from './sitemap';

export interface Deps {
  /** null when the shell can't be fetched and never was. */
  getShell(): Promise<string | null>;
  /** The published post with the slug, or null. */
  findPost(slug: string): Promise<Post | null>;
  /** The latest published posts, newest first. */
  latestPosts(limit: number): Promise<Post[]>;
  /** Every published post. */
  allPosts(): Promise<Post[]>;
}

/** The published posts. Reads made here bypass firestore.rules, so every query starts from this. */
function published(): Query {
  if (getApps().length === 0) initializeApp();
  return getFirestore().collection('posts').where('status', '==', 'published');
}

async function read(query: Query): Promise<Post[]> {
  const { docs } = await query.get();
  return docs.map((doc) => toPost(doc.id, doc.data()));
}

const liveDeps: Deps = {
  getShell: createShellCache((...args) => fetch(...args), Date.now).getShell,
  async findPost(slug) {
    const [post] = await read(published().where('slug', '==', slug).limit(1));
    return post ?? null;
  },
  latestPosts: async (limit) =>
    read(published().orderBy('publishedAt', 'desc').limit(limit)),
  allPosts: async () => read(published()),
};

const CACHE = {
  found: 'public, max-age=300, s-maxage=600',
  notFound: 'public, max-age=60, s-maxage=300',
  failed: 'no-store',
} as const;

const HTML = 'text/html; charset=utf-8';

function answer(
  res: Response,
  status: number,
  body: string,
  headers: Record<string, string>,
) {
  res
    .status(status)
    .set({ 'Content-Type': 'text/plain; charset=utf-8', ...headers })
    .send(body);
}

const unavailable = (res: Response) =>
  answer(res, 503, 'Service unavailable', {
    'Cache-Control': CACHE.failed,
    'Retry-After': '30',
  });

/** The work's result, or undefined once its failure is logged. */
async function attempt<T>(
  name: string,
  work: () => T | Promise<T>,
): Promise<T | undefined> {
  try {
    return await work();
  } catch (error) {
    console.error(`seo: ${name}`, errorCode(error));
    return undefined;
  }
}

/** A Firestore read with its deadline. */
const attemptRead = <T>(name: keyof Deps, work: () => Promise<T>) =>
  attempt(name, () => withDeadline(FIRESTORE_TIMEOUT_MS, work));

interface Page {
  status: number;
  caching: string;
  fill(shell: string): string;
}

const NOT_FOUND: Page = {
  status: 404,
  caching: CACHE.notFound,
  fill: notFoundPage,
};
/** The app alone, which asks for the posts itself. */
const FALLBACK: Page = {
  status: 200,
  caching: CACHE.failed,
  fill: fallbackPage,
};
const found = (fill: Page['fill']): Page => ({
  status: 200,
  caching: CACHE.found,
  fill,
});

async function findPage(path: string, tag: unknown, deps: Deps): Promise<Page> {
  if (path === '/blog') {
    const posts = await attemptRead('latestPosts', () =>
      deps.latestPosts(PAGE_SIZE),
    );
    if (!posts) return FALLBACK;
    // Any ?tag= counts, also one that is a list or an object.
    const filter =
      tag === undefined ? undefined : typeof tag === 'string' ? tag : '';
    return found((shell) => listPage(shell, posts, filter));
  }

  const slug = /^\/blog\/([^/]+)$/.exec(path)?.[1];
  if (!slug || !isValidSlug(slug)) return NOT_FOUND;
  const post = await attemptRead('findPost', () => deps.findPost(slug));
  if (post === undefined) return FALLBACK;
  return post ? found((shell) => postPage(shell, post)) : NOT_FOUND;
}

export async function handle(
  req: Request,
  res: Response,
  deps: Deps = liveDeps,
): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    answer(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
    return;
  }
  const path = req.path.replace(/\/$/, '');

  if (path === '/blog/rss.xml' || path === '/sitemap.xml') {
    const isFeed = path === '/blog/rss.xml';
    const xml = isFeed
      ? await attemptRead('latestPosts', async () =>
          rssXml(await deps.latestPosts(FEED_LIMIT)),
        )
      : await attemptRead('allPosts', async () =>
          sitemapXml(await deps.allPosts()),
        );
    if (xml === undefined) {
      unavailable(res);
      return;
    }
    answer(res, 200, xml, {
      'Content-Type': `application/${isFeed ? 'rss+xml' : 'xml'}; charset=utf-8`,
      'Cache-Control': CACHE.found,
    });
    return;
  }

  const [shell, page] = await Promise.all([
    deps.getShell(),
    findPage(path, req.query.tag, deps),
  ]);
  if (shell === null) {
    unavailable(res);
    return;
  }
  const html = await attempt('render', () => page.fill(shell));
  const { status, caching } = html === undefined ? FALLBACK : page;
  answer(res, status, html ?? FALLBACK.fill(shell), {
    'Content-Type': HTML,
    'Cache-Control': caching,
  });
}

export const seo: HttpsFunction = onRequest(
  {
    region: 'asia-south1',
    memory: '256MiB',
    maxInstances: 10,
    timeoutSeconds: 30,
  },
  (req, res) => handle(req, res),
);
