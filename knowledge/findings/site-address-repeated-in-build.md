---
type: Finding
title: The site's address is repeated in the build's code
description: build/prerender.ts and build/markdown.ts hold their own copy of the site's address, so changing SITE_URL alone would leave the sitemap and article links on the old one.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# The site's address is repeated in the build's code

## Finding

`SITE_URL` in `src/util/seo.ts` is not the only copy of the address. `build/prerender.ts` has its own, used for the sitemap, and `build/markdown.ts` has the host, used to tell a link to another site from one of this site. A comment in each says the build config's TypeScript project can't import from `src`. Changing `SITE_URL` alone would leave the generated sitemap naming the old address.

## Evidence

Final review (final-reviewer), Minor 9, at `build/prerender.ts:12` and `build/markdown.ts:6`: they "repeat the site's address, against the plan's 'Every absolute URL of this site is built from `SITE_URL` in `src/util/seo.ts`'." It noted the prerender could take it from the server entry it already loads. The ledger deferred it: "build/prerender.ts and build/markdown.ts repeat the site's address instead of using SITE_URL".

## Status

Open

## Sources

- `build/prerender.ts`
- `build/markdown.ts`
- `src/util/seo.ts`
