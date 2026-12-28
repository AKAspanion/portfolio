---
type: Finding
title: The site's address is written again outside SITE_URL
description: build/markdown.ts, the function's shell fetch and robots.txt hold their own copy of the site's address, so changing SITE_URL alone would break the blog's pages and leave links on the old one.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# The site's address is written again outside SITE_URL

## Finding

`SITE_URL` in `src/util/seo.ts` is not the only copy of the address. `build/markdown.ts` has the host, used to tell a link to another site from one of this site, because the build config's TypeScript project can't import from `src`. `SHELL_URL` in `functions/src/shell.ts` spells the address out while the origin check beside it uses `SITE_URL`, and `public/robots.txt` names the sitemap's. Changing `SITE_URL` alone would make the function refuse the shell it fetched, so blog pages would answer `503`, and would leave article links judged against the old host.

## Evidence

Final review (final-reviewer), Minor 9, at `build/prerender.ts:12` and `build/markdown.ts:6`: they "repeat the site's address, against the plan's 'Every absolute URL of this site is built from `SITE_URL` in `src/util/seo.ts`'." It noted the prerender could take it from the server entry it already loads. The ledger deferred it: "build/prerender.ts and build/markdown.ts repeat the site's address instead of using SITE_URL".

The blog's build removed the prerender's copy with its sitemap. The function's copy was seen by reading `functions/src/shell.ts` while the blog was recorded; no review raised it.

## Status

Open

## History

- 2026-12-28: the prerender held a copy for its sitemap; that is gone, and the function and `robots.txt` hold the others.

## Sources

- `build/markdown.ts`
- `build/prerender.ts`
- `functions/src/shell.ts`
- `public/robots.txt`
- `src/util/seo.ts`
