---
type: Test Strategy
title: Testing
description: Vitest unit and component tests in jsdom, and a Playwright suite run against the production build on desktop and mobile with axe accessibility checks and JavaScript-off cases.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Testing

## What is tested

**Unit and component (Vitest, `vitest.config.ts`, jsdom):**

- `src/__tests__/` — locale parity and content references ([[domain/locale-parity]]), redirects and the 404, project facts and articles, the server render of each page, the router's scrolling, the app factory, and that `firebase.json` redirects match the router.
- `src/util/__tests__/` — the ads loader, preferences (including throwing storage and the old JSON-encoded locale), hash lookup, page heads and the page-swap gate.
- `src/views/__tests__/` and `src/components/__tests__/` — each view, and the footer.
- `build/__tests__/` — the `ads.txt` files, the Markdown plugin and the prerender.

Components are mounted with `mountWithApp()` from `src/test/mount.ts`, which installs a testing Pinia, a memory-history router with the app's `routes`, Vuetify and i18n, and stubs the browser observers and `matchMedia` jsdom lacks.

**End to end (Playwright, `playwright.config.ts`, `e2e/`):** runs on a desktop Chrome and a Pixel 7 profile, against `vite preview` of the built `dist/`, and fails on any serious or critical axe violation. AdSense requests are blocked and counted; the ad tests skip when the build has no `VITE_ADSENSE_CLIENT`. `e2e/helpers.ts` holds what the specs share.

- `e2e/site.spec.ts` — the home sections, ad timing, redirects, menu, saved theme and language, static files, `/privacy`, hostile hashes.
- `e2e/projects.spec.ts` — the project pages, including with JavaScript off and with the app's script or an article failing.
- `e2e/scroll.spec.ts` — where the reader is left after a link, Back or reload.

A check that text is readable must test opacity as well as visibility: Playwright counts `opacity: 0` as visible, which is how `MaskText` hides text.

**Hosting itself** (clean URLs, redirects, the 404 status) is not in the suite: `vite preview` applies none of `firebase.json`. It is checked by hand on the emulator ([[integrations/firebase-hosting]]).

The other `src/components/` files have no specs of their own; they are covered through the view specs and e2e.

## How to run it

The policy's `checks.commands.test` and `checks.commands.e2e` ([[project/conventions]]). End-to-end tests need a fresh production build first, since Playwright serves `dist/`; locally it reuses a preview server that is already running. CI runs both ([[quality/ci]]).

## History

- 2026-12-23: one end-to-end spec for a single page; now project pages are tested with JavaScript off and scroll positions have their own spec, because each page's text must be readable without the app. See [Public pages are rendered to HTML at build time](../decisions/prerendered-pages.md).

## Sources

- `vitest.config.ts`
- `playwright.config.ts`
- `src/test/mount.ts`
- `src/__tests__/content.spec.ts`
- `src/__tests__/router.spec.ts`
- `src/__tests__/hosting.spec.ts`
- `src/__tests__/entryServer.spec.ts`
- `src/__tests__/scrollBehavior.spec.ts`
- `src/__tests__/articles.spec.ts`
- `src/util/__tests__/ads.spec.ts`
- `src/util/__tests__/preferences.spec.ts`
- `src/util/__tests__/sections.spec.ts`
- `src/util/__tests__/pageSwap.spec.ts`
- `src/views/__tests__/HomeView.spec.ts`
- `src/views/__tests__/NotFound.spec.ts`
- `src/views/__tests__/PrivacyPolicy.spec.ts`
- `src/views/__tests__/ProjectView.spec.ts`
- `src/components/__tests__/SiteFooter.spec.ts`
- `build/__tests__/adsense.spec.ts`
- `build/__tests__/markdown.spec.ts`
- `build/__tests__/prerender.spec.ts`
- `e2e/helpers.ts`
- `e2e/site.spec.ts`
- `e2e/projects.spec.ts`
- `e2e/scroll.spec.ts`
- `package.json`
