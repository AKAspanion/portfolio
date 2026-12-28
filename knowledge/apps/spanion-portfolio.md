---
type: Application
title: spanion-portfolio (web)
description: The portfolio web app at the repository root — Vue 3, Vite, Vuetify, Pinia, Vue Router and vue-i18n in TypeScript.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# spanion-portfolio (web)

## Role

The web app at spanion.in; the only other application is the blog's function ([[apps/seo-function]]). See [[project/overview]] for what it shows and [[project/architecture]] for how it starts and where data comes from.

## Stack

Vue 3 with `<script setup>` and TypeScript, built by Vite; Vuetify for layout, theming and icons (`vite-plugin-vuetify` auto-imports components); Pinia for UI state; Vue Router with HTML5 history; vue-i18n in composition mode; `markdown-it` at build time only; on the blog's routes, the Firebase SDK and TipTap. Versions are in `package.json`; the Node version is in `.nvmrc` and `engines.node` in `package.json`.

## Entry points

- `index.html` — the shell: the fonts, the script that hides the served HTML while the app loads, and a head the build and the app replace ([[findings/index-html-head-is-overwritten]]); loads `src/main.ts`.
- `src/main.ts` — creates the app with `createPortfolio()` (`src/app.ts`) and mounts it.
- `src/entry-server.ts` — renders one public page to HTML for the build.
- `src/App.vue` — the page shell.
- `vite.config.ts` — plugins (`vue`, `vuetify`, `adsense`, `markdown`, `prerender`) and the `@` alias.
- The dev server port is Vite's default; the preview port is set in `scripts.preview` in `package.json` and in `PORT` in `playwright.config.ts`.

## Screens and routes

Routes are defined in `src/router/index.ts`: `/` (`home`, `HomeView`), `/projects/:slug` (`project`, `ProjectView`, [[features/project-pages]]), `/privacy` (`privacy`, `PrivacyPolicy`, [[features/privacy-policy]]), the blog's `/blog`, `/blog/:slug`, `/blog/manage` and `/blog/manage/:id` ([[features/blog]]), the redirects in `legacyPaths`, and the `not-found` catch-all. The pages are in `src/views/`; `src/views/NavMenu.vue` is an overlay shown on every page.

## Depends on

- [[integrations/google-adsense]] — ads on the home, project and blog pages.
- Firestore, Cloud Storage and Firebase Authentication — the blog ([[features/blog]]).
- [[integrations/firebase-hosting]] — where it is served from.
- Google Fonts (Roboto, Rubik), linked from `index.html`.

## History

- 2026-12-28: was the only application, with no backend; now it has the blog's routes and Firebase services, beside a Cloud Function. See [Blog](../features/blog.md).
- 2026-12-23: was a single page with a `<noscript>` fallback; now project pages exist and each public page is rendered to HTML at build time, because AdSense rejected the site. See [Public pages are rendered to HTML at build time](../decisions/prerendered-pages.md).

## Sources

- `package.json`
- `.nvmrc`
- `index.html`
- `src/app.ts`
- `src/main.ts`
- `src/entry-server.ts`
- `src/App.vue`
- `src/router/index.ts`
- `src/views/HomeView.vue`
- `src/views/ProjectView.vue`
- `src/views/PrivacyPolicy.vue`
- `src/views/NotFound.vue`
- `src/views/NavMenu.vue`
- `vite.config.ts`
- `playwright.config.ts`
