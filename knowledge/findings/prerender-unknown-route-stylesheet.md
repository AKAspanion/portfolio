---
type: Finding
title: A new public route would get the not-found page's stylesheet
description: viewOf() in the prerender lists views by hand and falls back to NotFound.vue, so a public route it doesn't know is built with the wrong stylesheet and no error.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# A new public route would get the not-found page's stylesheet

## Finding

`viewOf()` in `build/prerender.ts` keeps the path-to-view list by hand and answers `src/views/NotFound.vue` for any path it doesn't know. A public page added without updating it is built with the 404 page's stylesheet, and the build passes. A visitor would see that page unstyled until the app loads, and for good with JavaScript off. Today's public pages are all listed.

## Evidence

Final review (final-reviewer), Minor 8, at `build/prerender.ts:131`: "the path-to-view list is kept by hand and falls back to `NotFound.vue`, so a new public route gets the wrong stylesheet with no error." It suggested throwing for an unknown path other than the 404. The ledger deferred it: "build/prerender.ts viewOf falls back to NotFound.vue's stylesheet for a public route it doesn't know".

## Status

Open

## Sources

- `build/prerender.ts`
- `src/views/NotFound.vue`
