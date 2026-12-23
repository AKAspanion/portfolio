---
type: Finding
title: The not-found page has no privacy link
description: The spec asks for a privacy link in the footer of every page, but the 404 page has no footer; the plan narrowed it to the home and project pages.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# The not-found page has no privacy link

## Finding

`src/views/NotFound.vue` doesn't use `SiteFooter`, so a visitor on a 404 has no link to the privacy policy. The spec asks for the link on every page. The page carries no ads.

## Evidence

Final review (final-reviewer), Minor 10: "`src/views/NotFound.vue`: no Privacy link, though the spec says 'every page'. The plan narrowed it to home and project pages. Fine to accept, but the spec should say so." The ledger deferred it: "NotFound.vue has no Privacy link, though the spec says every page".

## Status

Open

## Sources

- `src/views/NotFound.vue`
- `src/components/SiteFooter.vue`
- `docs/specs/2026-12-22-project-pages.md`
- `docs/plans/2026-12-22-project-pages.md`
