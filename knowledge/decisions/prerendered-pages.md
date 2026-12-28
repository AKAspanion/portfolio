---
type: Decision
title: Public pages are rendered to HTML at build time
description: vite build writes each public page to its own HTML file, and the browser starts the app fresh over it without hydrating, because theme, language and screen size are known only in the browser.
status: draft
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# Public pages are rendered to HTML at build time

## Context

The site is a single-page app: every path was served the same `index.html`, so a crawler that doesn't run JavaScript saw no content ([[requirements/project-pages]]). Three ways to put each page's text in the served HTML were weighed:

- **Vue's server renderer at the end of the build**, one file per public route.
- **Opening each page in a headless browser and saving it**: needs Chromium in the deploy job, and saves the home page mid-animation with its text still hidden.
- **Moving to a framework such as Nuxt**: solves it fully, but rewrites a working site.

## Decision

`build/prerender.ts` runs inside `vite build`. It builds `src/entry-server.ts` for Node and renders each public page, so every existing command and workflow keeps working.

- **No hydration.** The browser starts the app fresh over the HTML. Theme, language and screen size are only known in the browser, so hydrating would mismatch. The HTML is rendered in English, in the light theme and the desktop layout.
- **No flash.** An inline script in `index.html` keeps the HTML hidden while the app loads, so the intro looks as before. It shows if the app's script fails to load, after a timeout, and at once with JavaScript off.
- **A broken page fails the build**, naming its route: a render error, no `<h1>`, or a page that resolves to the not-found page.

## Consequences

- Code that runs while a page renders can't touch the browser: it moves to `onMounted` or gets an `import.meta.env.SSR` guard.
- A new public route goes in `publicPages` (`src/entry-server.ts`), gets its head in `headFor()` there, and its view in `viewOf()` in `build/prerender.ts`, which links its stylesheet ([[findings/prerender-unknown-route-stylesheet]]).
- The built files include `404.html` and `app.html` (the app with no page content, `noindex`, for pages filled in elsewhere, as the blog's function does). The blog's pages are not prerendered, and the build writes no sitemap ([[decisions/blog-seo-function]]).
- What Hosting does with these files is in [[integrations/firebase-hosting]].

## History

- 2026-12-28: the build also wrote `sitemap.xml`; now the blog's function writes it, because it lists posts published without a build.

## Assumed

The developer approved the spec that records this on 2026-12-22. They were not asked to confirm this concept.

## Sources

- `build/prerender.ts`
- `src/entry-server.ts`
- `src/app.ts`
- `src/main.ts`
- `src/styles/main.css`
- `index.html`
- `vite.config.ts`
- `docs/specs/2026-12-22-project-pages.md`
