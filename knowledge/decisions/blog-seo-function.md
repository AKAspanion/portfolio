---
type: Decision
title: A Cloud Function serves the blog's public pages to crawlers and link previews
description: The blog's public URLs and its sitemap and feed go through a Cloud Function that fills the site's empty shell, app.html, with each page's tags, structured data and article, so bots that don't run JavaScript see real content.
status: draft
work_item: tmp-blog
generated: { by: claude-code/claude-opus-5-5, at: 2026-11-03T05:27:28Z }
---

# A Cloud Function serves the blog's public pages to crawlers and link previews

## Context

The site is a single-page app whose pages are otherwise rendered to HTML at build time ([[decisions/prerendered-pages]]), which a post published from the web manager can't be. Google runs JavaScript, so it can read tags set in the browser. Link-preview bots (WhatsApp, X, LinkedIn, Slack) and Bing's first pass don't, so a shared post would show another page's title and image. The owner asked for the blog to have every SEO feature: per-post previews, structured data, a sitemap with posts, a feed, robots rules and canonical links.

Three ways were weighed: a Cloud Function behind Hosting for the blog's public URLs; prerendering static HTML on publish through a GitHub Action, which needs a token reachable from the manager and adds minutes per publish; and tags set only in the browser, which leaves previews broken.

## Decision

A 2nd-gen HTTPS Cloud Function, `seo`, in `asia-south1` beside Firestore, answers the blog list, each post, the sitemap and the RSS feed through Hosting rewrites. It fetches the live shell, `https://spanion.in/app.html`, replaces the block between `<!-- seo:start -->` and `<!-- seo:end -->` with the page's own title, description, canonical link, Open Graph and Twitter tags and JSON-LD, and for a post also places the rendered article and the post's data in the page. A missing post answers a real `404`. The sitemap and the RSS feed are generated from published posts. Responses are cached at Hosting's edge for `s-maxage=600`.

- **The shell** is `app.html` and not `index.html`, which holds the home page's text. A response is used only when the address it finally came from has the origin `https://spanion.in`, so a redirect can't put another host's page on this site.
- **A missing post** gets the not-found head (`notFoundHead()` in `src/util/seo.ts`).
- **When Firestore fails**, the shell is served with its `seo` block emptied, uncached: left as it is, its `noindex` would hide a real post from search.

Chosen because it is the only option that gives every crawler and preview bot the right content on first request without a rebuild per post, and the project is already on the Blaze plan ([[decisions/blog-firebase-manager]]).

## Consequences

- The site gains server code: a `functions/` package, deployed with the site.
- The function reads Firestore with admin rights, which bypass the security rules, so it must filter on `status == 'published'` itself.
- The build stops writing its own sitemap in the same deploy: Hosting serves a real file before any rewrite, so it would hide the function's.
- A new post reaches crawlers within the edge cache's ten minutes.
- How the function answers each address is in [[apps/seo-function]].

## History

- 2026-12-23: the function fetched `index.html`, a missing post got the home head plus `noindex`, a failed read served the shell unchanged and a hand-written sitemap file was to go; now it fetches `app.html` from this origin only, with the heads above, and the build's sitemap goes, because the project pages gave `index.html` the home page's text. See [Public pages are rendered to HTML at build time](../decisions/prerendered-pages.md).

## Sources

- `functions/src/index.ts`
- `functions/src/shell.ts`
- `functions/src/pages.ts`
- `docs/specs/2026-11-03-blog.md`
- `src/util/seo.ts`
- `build/prerender.ts`
- `index.html`
- `firebase.json`
