---
type: Finding
title: index.html's page head repeats homeHead() and is overwritten
description: The title, description and structured data written in index.html are replaced by homeHead() in every build and in the running app, and nothing compares the two, so editing the HTML changes nothing that ships.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# index.html's page head repeats homeHead() and is overwritten

## Finding

The block between the `seo` markers in `index.html` repeats `homeHead()` in `src/util/seo.ts`. The build replaces the block in every page it writes (`fillShell()` in `build/prerender.ts`), and the app sets the head again as it starts (`src/main.ts`). Someone who edits the title or description in `index.html` sees it on the dev server only until the app mounts, and never in production. Change `homeHead()`.

## Evidence

Final review (final-reviewer), Minor 12: "`index.html`: its static head repeats `homeHead()`, and nothing I found compares the two." The ledger deferred it: "index.html's static head repeats homeHead() and no test compares them". The effect above was checked against the three files when this was written.

## Status

Open

## Sources

- `index.html`
- `src/util/seo.ts`
- `build/prerender.ts`
- `src/main.ts`
