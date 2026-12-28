---
type: Integration
title: Firebase Hosting
description: Where the built site is served from — the project, clean URLs, redirects and a real 404, security headers and cache rules in firebase.json, how deploys reach it and how to check it locally.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Firebase Hosting

## What it is used for

Serving `dist/` as the production site at spanion.in and at the project's `.web.app` address (both named in `README.md`).

## Configuration

- **Project:** the default project in `.firebaserc`; CI uses the FIREBASE_PROJECT_ID variable ([[quality/ci]]).
- **What is served:** `hosting.public` in `firebase.json` is `dist`; dotfiles and `node_modules` are ignored.
- **One file per page:** `cleanUrls` is on and trailing slashes off, so `/projects/:slug` serves that project's HTML file. There is no catch-all rewrite: an unknown path gets `404.html` with status 404 ([[features/not-found-and-redirects]]).
- **The blog's rewrites:** the manager's addresses get `app.html`; the other `/blog` addresses and `sitemap.xml` go to the function ([[apps/seo-function]]). The order matters. The build writes no sitemap, because Hosting serves a real file before any rewrite.
- **Beyond Hosting:** `firebase.json` also holds the Firestore and Storage rules, the indexes, the function and the emulators' ports.
- **Redirects:** each old address in `legacyPaths` is a `301` in `firebase.json`; `src/__tests__/hosting.spec.ts` keeps the two equal.
- **Headers:** security headers on every path ([[security/data-protection]]) and `Cache-Control` rules per path. The reason for `no-cache` on the HTML is in commit `28afb4f`: `index.html` had been cached for an hour while deploys removed the old JavaScript. Hashed files under `/assets/` are cached as immutable; `/images/` for a shorter time. The `no-cache` rules leave out the addresses the function answers, so its own `Cache-Control` arrives (checked in the emulator, not on the live site).
- **Deploying:** `deploy.yml` on every push to `master`: the function, rules and indexes first, then Hosting with `FirebaseExtended/action-hosting-deploy` and the FIREBASE_SERVICE_ACCOUNT secret ([[quality/ci]]). By hand, `pnpm run deploy` (`scripts.deploy` in `package.json`) builds and deploys Hosting only, and `pnpm run deploy:functions` the function only, each with `firebase-tools` at a pinned version.

## Checking it locally

`vite preview` applies none of `firebase.json`, so redirects, clean URLs and the 404 status need the Hosting emulator. Run it from the repository root, after a build. `--ignore-workspace` keeps the project's overrides out of `firebase-tools`, which crashes on the first request without it ([[decisions/pnpm]]):

```sh
pnpm --ignore-workspace dlx firebase-tools@<version in scripts.deploy> emulators:exec --only hosting --project demo-portfolio "<request script>"
```

For the blog's rewrites and headers, start the functions and Firestore emulators too, after `build:functions` (`README.md`, "Checking the function in the emulators").

Its limits:

- macOS holds port 5000, so the emulator listens on another port (5002 when this was checked).
- A path with a broken escape, such as `/projects/%E0`, crashes the emulator. What production Hosting answers there has not been checked.

## Failure modes

- **Old tabs after a deploy** may ask for chunks that no longer exist; the router reloads once to pick up the new version ([[features/not-found-and-redirects]]).
- **Old service worker.** An earlier version registered a caching service worker; `public/sw.js` now replaces it with one that clears its caches and unregisters itself. Its comment says to keep it at that URL until old visitors have cycled out ([[risks/debt]]).
- **Missing deploy settings** stop the deploy job with an error naming them.

## History

- 2026-12-28: every address was a static file and only Hosting was deployed; now the blog's public addresses and the sitemap go to a Cloud Function, and rules, indexes and the function deploy before Hosting, because of the blog. See [A Cloud Function serves the blog's public pages](../decisions/blog-seo-function.md).
- 2026-12-27: the emulator had to run from an empty folder outside the project; now it runs from the repository root with `--ignore-workspace`, because that flag was tried and keeps the overrides out. See [pnpm is the package manager](../decisions/pnpm.md).
- 2026-12-23: every path that wasn't a file was served `index.html` with status 200; now each public page is its own file with clean URLs, old addresses redirect with a `301` and unknown paths answer 404, because AdSense rejected the site and crawlers saw no content. See [Public pages are rendered to HTML at build time](../decisions/prerendered-pages.md).

## Sources

- `firebase.json`
- `.firebaserc`
- `package.json`
- `pnpm-workspace.yaml`
- `README.md`
- `public/sw.js`
- `.github/workflows/deploy.yml`
- `src/router/index.ts`
- `src/__tests__/hosting.spec.ts`
- `build/prerender.ts`
