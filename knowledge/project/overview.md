---
type: Project Overview
title: Overview
description: spanion.in — Ankit Kumar Pandit's portfolio site, an English/Hindi home page and English project pages; what it shows and its parts.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Overview

## Purpose

The personal portfolio of Ankit Kumar Pandit, a software engineer, served at spanion.in (`SITE_URL` in `src/util/seo.ts`). The home page introduces him, then shows an about section, his projects, skills, work experience and contact links. Every project has a page of its own ([[features/project-pages]]), and there is a privacy policy. The interface can be read in English or Hindi and in a light or dark theme; the project articles are in English only.

There are no accounts, no forms and no backend: everything shown comes from files in the repository. The site carries Google AdSense ads on the home page and the project pages once their content is on screen ([[domain/ads-on-content-pages]]).

## Applications

- One web app at the repository root, `spanion-portfolio` ([[apps/spanion-portfolio]]): Vue 3 + Vite, built to `dist/` and served by Firebase Hosting ([[integrations/firebase-hosting]]).
- Vite build plugins in `build/`: the AdSense tag and files ([[integrations/google-adsense]]), Markdown articles, and the rendering of each public page to HTML ([[decisions/prerendered-pages]]).

How the parts fit is in [[project/architecture]]; the content each section shows is described in [[data/model]].

## Open

The questions found while learning the code are answered; see [[decisions/adsense-required-for-deploy]], [[decisions/scoped-component-styles]] and [[decisions/privacy-policy-linked-from-footer]]. Still open: [[questions/ad-script-on-privacy]].

## History

- 2026-12-27: was six projects with a page of their own; now every project has one. See [Project pages with real content](../requirements/project-pages.md).
- 2026-12-23: was a single page a visitor scrolls, with ads on the home page only; now there are project pages with ads too, because AdSense rejected the site for low value content. See [Project pages with real content](../requirements/project-pages.md).

## Sources

- `README.md`
- `src/util/seo.ts`
- `build/adsense.ts`
- `build/markdown.ts`
- `build/prerender.ts`
- `package.json`
- `src/views/HomeView.vue`
