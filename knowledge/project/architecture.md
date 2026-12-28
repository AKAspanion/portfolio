---
type: Architecture
title: Architecture
description: A Vue 3 single-page app on Firebase Hosting, static but for the blog's Firebase services and one Cloud Function — startup order, data flow to screen, scrolling and the build steps.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Architecture

## Services

The site is the static files Vite writes to `dist/`, uploaded to Firebase Hosting. Only the blog has a backend: Firestore for posts, Cloud Storage for images, Firebase Authentication for the owner's sign-in, and one Cloud Function ([[apps/seo-function]]), all in the same Firebase project and deployed with the site. Only the blog's routes load the Firebase SDK. At runtime the browser talks to:

- Firebase Hosting, which serves each public page's own HTML file, sends the blog's public addresses to the function and answers other unknown paths with a 404 — see [[integrations/firebase-hosting]];
- on the blog's pages, Firestore, Storage and Authentication, and YouTube for a post with a video;
- Google Fonts, linked from `index.html` (Roboto and Rubik);
- Google AdSense, whose script `src/util/ads.ts` adds on demand — see [[integrations/google-adsense]].

## Build

The site has no background work. Beyond Vite and Vue, `vite.config.ts` registers three plugins of its own, all in `build/`:

- `adsense()` — the AdSense site tag and `ads.txt` files ([[integrations/google-adsense]]);
- `markdown()` — turns a project article into HTML, and writes each article image's size into it ([[features/project-pages]]);
- `prerender()` — renders every public page to its own HTML file after the browser build ([[decisions/prerendered-pages]]).

## Data flow

1. **The app** is built by `createPortfolio()` in `src/app.ts`: a new app, router, Pinia and Vuetify on each call, sharing the translations. The browser (`src/main.ts`) and the build (`src/entry-server.ts`) both use it, so nothing it imports may touch the browser.
2. **Startup** (`src/main.ts`): installs wheel smoothing (`src/util/smoothScroll.ts`), waits for the first route, and on a project page fetches its article before mounting, so the text in the served HTML doesn't vanish for a moment. It then sets the home page's head, keeps `<html lang>` in step with the locale and mounts `#app`, replacing the served HTML without hydrating it. If the view or article fails to load and the HTML has content, the error is logged and the HTML is kept; with none, the app mounts anyway.
3. **Preferences**: the theme and locale are read from localStorage before the plugins are created (`initialTheme()` and `initialLocale()` in `src/util/preferences.ts`) — see [[features/theme-and-language]].
4. **Content**: `src/content.ts` imports one JSON file per kind per locale from `src/assets/json/<locale>/`; UI strings come from `src/assets/i18n/<locale>/lang.json` through vue-i18n. Project pages read `src/projects.ts` and their Markdown articles, loaded by `src/articles.ts`. Blog posts are read from Firestore at runtime, or from the page when the function wrote one in ([[features/blog]]) — see [[data/model]].
5. **Page heads**: `src/util/seo.ts` describes each page's head; the build writes it into the HTML and the views apply it with `setHead()` (`src/util/head.ts`), restoring the previous one when they leave.
6. **Shell** (`src/App.vue`): the fixed chrome (logo, menu button, scroll progress, social links, animated cursor) and the full-screen `NavMenu`, around a `<router-view>` with a page transition.
7. **Shared UI state** lives in one Pinia store, `useUiStore` in `src/stores/ui.ts`: `loaded` (intro finished), `navMenu` (menu open), `scrollPos`, and the cursor tooltip.
8. **Routes** (`src/router/index.ts`): `/`, `/projects/:slug`, `/privacy`, the blog's four ([[features/blog]]), redirects for old addresses, and the 404 — see [[features/not-found-and-redirects]].
9. **Scrolling**: the router's `scrollBehavior` returns a reader to their place on Back, Forward and reload, leaves a first load and a move within one page alone, and otherwise starts a new page at the top. It waits for the page transition and the article through `src/util/pageSwap.ts`. The position is also saved on `beforeunload`, because Chromium doesn't keep the router's own save across a reload.

## History

- 2026-12-28: there was one static deployable with no server code or database; now the blog uses Firestore, Storage, Authentication and a Cloud Function, because posts are written on the live site. See [Blog posts are managed in a Firebase-backed web manager](../decisions/blog-firebase-manager.md).
- 2026-12-23: was one `index.html` served for every path, an app created in `src/main.ts` and no scroll handling; now each public page is rendered to HTML at build time from a shared app factory, and the router places the scroll, because AdSense rejected the site and crawlers saw no content. See [Public pages are rendered to HTML at build time](../decisions/prerendered-pages.md).

## Sources

- `src/app.ts`
- `src/main.ts`
- `src/entry-server.ts`
- `src/App.vue`
- `src/router/index.ts`
- `src/util/pageSwap.ts`
- `src/util/seo.ts`
- `src/util/head.ts`
- `src/stores/ui.ts`
- `src/content.ts`
- `src/projects.ts`
- `src/util/preferences.ts`
- `src/util/smoothScroll.ts`
- `src/util/ads.ts`
- `vite.config.ts`
- `build/adsense.ts`
- `build/markdown.ts`
- `build/prerender.ts`
- `firebase.json`
- `index.html`
- `src/articles.ts`
- `src/posts.ts`
- `src/plugins/firebase.ts`
- `functions/src/index.ts`
