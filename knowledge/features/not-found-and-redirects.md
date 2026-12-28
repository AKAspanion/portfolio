---
type: Feature
title: Not-found page and old URLs
description: Old addresses redirect to the page that replaced them or home, every other unknown path is a noindex 404 with status 404 and no ads, and a stale chunk after a deploy triggers one reload.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Not-found page and old URLs

## What it does

The site used to have separate pages per section and for older projects. Those URLs now land on the page that replaced them or on the home page, and any other unknown path shows a simple 404 page with a link back to the portfolio.

## Screens and routes

Defined in `src/router/index.ts`:

- `legacyPaths` — old section URLs redirect to `/`; an old project address goes to its project's page. The comment there gives the reason: older URLs must never render an empty or under-construction screen. `firebase.json` holds the same list as `301` redirects, and `src/__tests__/hosting.spec.ts` keeps the two equal.
- `/projects/:slug` matches only the slugs in `projectPages`; any other `/projects/...` address is a 404 ([[features/project-pages]]).
- `/privacy` is a real route ([[features/privacy-policy]]), so it never reaches the catch-all.
- `/:pathMatch(.*)*` → route `not-found`, lazy-loading `src/views/NotFound.vue`.

## Rules

- **A real 404.** Hosting answers an unknown path with the built `404.html` and status 404 ([[integrations/firebase-hosting]]). Under `/blog`, the function answers a missing post or path with a 404 of its own ([[apps/seo-function]]), and the post page shows the same not-found content.
- **Not indexed.** The 404 head (`notFoundHead()` in `src/util/seo.ts`) is `noindex` with no canonical link. It is written into `404.html` at build time and applied by `NotFound.vue` while shown, which restores the previous head when it leaves.
- **No ads.** The 404 page never loads AdSense; an in-app navigation to a 404 after ads loaded elsewhere reloads the page fresh — [[domain/ads-on-content-pages]].
- **Controls shown at once.** `NotFound.vue` sets `ui.loaded` on mount, so the logo and menu button appear without the home page's intro.
- **Stale chunks after a deploy.** If a lazy-loaded chunk fails to import (`router.onError`), the router does a full page load of the target once; the `chunk-reload` key in sessionStorage stops it from looping on the same path. The address it loads is prefixed with the site's own origin, because the visitor chooses the path and `//host/...` alone would leave the site. A project article that fails twice reloads too ([[features/project-pages]]).
- **Static files stay files.** `robots.txt` in `public/` is served as itself (checked in `e2e/site.spec.ts`). `sitemap.xml` is not a file: the function writes it.

## History

- 2026-12-28: the build wrote `sitemap.xml` and every unknown path was Hosting's to answer; now the function writes the sitemap and answers unknown paths under `/blog`, because posts are published without a build. See [A Cloud Function serves the blog's public pages](../decisions/blog-seo-function.md).
- 2026-12-27: old addresses of projects without a page went home; now those projects have pages, five of them at the very addresses that redirected, so the redirects are gone. A browser that cached the old `301` may still land on the home page. See [Project pages](project-pages.md).
- 2026-12-23: every old address went home, every unknown path was served `index.html` with status 200 and `NotFound.vue` rewrote the head itself; now old project addresses go to their page, unknown paths answer 404 and the head comes from `src/util/seo.ts`, because AdSense rejected the site for screens without publisher content. See [Project pages with real content](../requirements/project-pages.md).
- 2026-11-03: `/privacy` became a real route, so it no longer falls to the 404 page. See [Privacy policy page](privacy-policy.md).

## Sources

- `src/router/index.ts`
- `src/views/NotFound.vue`
- `src/util/seo.ts`
- `src/util/head.ts`
- `src/util/ads.ts`
- `public/robots.txt`
- `build/prerender.ts`
- `firebase.json`
- `src/__tests__/router.spec.ts`
- `src/__tests__/hosting.spec.ts`
- `src/views/__tests__/NotFound.spec.ts`
- `e2e/site.spec.ts`
- `e2e/projects.spec.ts`
