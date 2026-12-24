---
type: Finding
title: A position left by Back or Forward is lost by a later reload
description: Scroll positions left by Back or Forward are kept in memory only, so after a later reload the next Back lands on an older position.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# A position left by Back or Forward is lost by a later reload

## Finding

On a project page reached with Back, a reader scrolls down, presses Forward, reloads and presses Back. The page opens at the position from an earlier visit, not where they left it. vue-router keeps these positions in memory only. The site's own reload at the not-found page does the same. The router saves only the current entry's position before a reload (`keepScrollForReload()` in `src/router/index.ts`).

## Evidence

Fix-wave re-review (final-r1-reviewer), Minor 3, at `src/router/index.ts:112-128`: "A position left by Back or Forward is lost by a later reload." It measured a position from an earlier visit at both widths, and said the build before the fix gave the top instead, so this is not a regression. It suggested accepting it, or keeping the positions in `sessionStorage`. The ledger deferred it: "A position left by Back or Forward is lost after a later reload, so the next Back lands on an older one".

## Status

Open

## Sources

- `src/router/index.ts`
