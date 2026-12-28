import type { Post } from '@/posts';
import { renderPost } from '@/util/renderPost';
import {
  headHtml,
  httpsUrl,
  listHead,
  listJsonLd,
  notFoundHead,
  postHead,
  toEmbedded,
} from '@/util/seo';

import { escapeHtml, jsonForScript } from './escape';
import { injectApp, injectHead } from './shell';

export const FIRESTORE_TIMEOUT_MS = 5000;

function dateHtml({ publishedAt, lang }: Post): string {
  if (!publishedAt) return '';
  const date = publishedAt.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
  return `<p><time datetime="${publishedAt.toISOString()}">${escapeHtml(date)}</time></p>`;
}

function coverHtml({ cover }: Post): string {
  const url = httpsUrl(cover?.url);
  if (!cover || !url) return '';
  return `<img src="${escapeHtml(url)}" alt="${escapeHtml(cover.alt)}" width="${Number(cover.width)}" height="${Number(cover.height)}" />`;
}

/** The post as text to read before the app starts, which then replaces it. */
const articleHtml = (post: Post) =>
  [
    `<article lang="${escapeHtml(post.lang)}">`,
    `<h1>${escapeHtml(post.title)}</h1>`,
    dateHtml(post),
    coverHtml(post),
    renderPost(post.content),
    '</article>',
  ].join('');

/** A post's page. #post-data saves the browser from asking for the post again. */
export function postPage(shell: string, post: Post): string {
  const data = `<script id="post-data" type="application/json">${jsonForScript(toEmbedded(post))}</script>`;
  // Neither the head nor the data holds a raw "<" from the post, so the first
  // #app and the first </body> are the shell's own.
  const page = injectHead(shell, headHtml(postHead(post))).replace(
    '</body>',
    () => `${data}\n</body>`,
  );
  return injectApp(page, articleHtml(post));
}

export function listPage(shell: string, posts: Post[], tag?: string): string {
  const head = { ...listHead({ tag }), jsonLd: listJsonLd(posts) };
  return injectHead(shell, headHtml(head));
}

export function notFoundPage(shell: string): string {
  return injectHead(shell, headHtml(notFoundHead()));
}

/** The shell without its noindex, for a post that may well be there. */
export function fallbackPage(shell: string): string {
  return injectHead(shell, '');
}
