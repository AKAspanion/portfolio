---
type: Application
title: seo (blog function)
description: The Cloud Function in functions/ that answers the blog's public pages, the sitemap and the RSS feed by filling the live app.html, and how it is bundled and cached.
status: draft
work_item: tmp-blog
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-28T04:07:38Z }
---

# seo (blog function)

## Role

The site's only server code. Why it exists, and what it takes from the live site, is in [[decisions/blog-seo-function]]. Which addresses reach it is in `firebase.json` ([[integrations/firebase-hosting]]); the manager's never do.

## What it answers

`handle()` in `functions/src/index.ts`. Only `GET` and `HEAD`.

- **A published post:** the shell with the post's head, its article in `#app` and the post as `#post-data` for the browser.
- **The list:** the head and JSON-LD naming the latest posts. `#app` stays empty, so without JavaScript the list page shows no posts.
- **A missing or draft post, a bad slug or a deeper path:** a `404` with the not-found head.
- **The sitemap and the feed (`sitemap.xml`, `rss.xml`):** from the published posts. The sitemap's fixed pages are `STATIC_PAGES` in `functions/src/sitemap.ts`, where a new page with a route of its own is added; project pages add themselves.

## Caching and failures

- Found and not-found pages are cached at Hosting's edge for minutes (`CACHE` in `functions/src/index.ts`). So a direct load can show a post as it was before an edit, an unpublish or a delete until the cache expires; moving around inside the app reads Firestore.
- When Firestore fails or is late, or a post can't be rendered, the shell is served with no head of its own and not cached, so the app loads the post itself.
- With no shell at all, or for a feed or sitemap that can't be read, it answers `503` with `Retry-After`.
- The shell is kept in memory for a short time, and the last good copy is used while a new one can't be fetched (`functions/src/shell.ts`, which holds the deadlines and size cap).
- Log lines hold the step and an error code, never post content.

## Rules

- **Admin reads bypass the security rules**, so every query starts from the one that filters on published posts.
- **Shared code.** It imports the site's post helpers, renderer and head helpers from `src/`, so the browser and the function describe a post alike. Those modules must load in Node: `src/plugins/firebase.ts` reads `import.meta.env` only inside functions, and the article loader is apart from the project list (`src/articles.ts`), because only Vite has `import.meta.glob`.
- **`happy-dom` is a dependency for the function's build only:** `@tiptap/html`'s server build needs it. It must never reach a browser chunk. `renderPost()` was kept on `generateHTML` for both sides at the cost of a larger bundle.
- **Bundling** is `build:functions` in `package.json`: esbuild with the function's `tsconfig.json` for the `@/` alias, and a `createRequire` banner because `happy-dom`'s `ws` uses `require`.
- `functions/` is a package of its own ([[decisions/pnpm]]).
- It runs as the project's default compute service account, which must be able to read Firestore (`README.md`).

## Assumed

Built by a plan run, not yet deployed or tried on the live project, and nobody has reviewed it.

## Sources

- `functions/src/index.ts`
- `functions/src/shell.ts`
- `functions/src/pages.ts`
- `functions/src/sitemap.ts`
- `functions/src/feed.ts`
- `functions/src/escape.ts`
- `functions/package.json`
- `functions/tsconfig.json`
- `package.json`
- `firebase.json`
- `src/plugins/firebase.ts`
- `src/articles.ts`
- `src/util/renderPost.ts`
- `src/util/seo.ts`
- `README.md`
