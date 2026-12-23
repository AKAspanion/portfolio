---
type: Finding
title: Back to a slow article can show an almost empty screen
description: After a reload of another page, Back to a project whose article is slow to arrive can leave the screen almost empty until it does, on a desktop.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# Back to a slow article can show an almost empty screen

## Finding

On `/privacy`, a reader reloads, scrolls to the end and presses Back to a project whose article is slow. The project page stays at the policy's scroll position, inside the blank space held for the article: at a desktop width only the fixed controls and a few links show until the article arrives, then the position is right. The reload matters, because an article already loaded in the visit is in memory.

## Evidence

Fix-wave re-review (final-r1-reviewer), Minor 1, at `src/router/index.ts:98-102`: "While a slow article is awaited on Back, the screen can be almost empty ... At 390 px the end of the page shows." It called it minor because it ends when the fetch succeeds or fails and the page can be scrolled meanwhile, and suggested scrolling to the top first, then to the saved position once the page is whole. The ledger deferred it: "Back to a project whose article is slow shows an almost empty screen until it arrives, after a reload of /privacy".

## Status

Open

## Sources

- `src/router/index.ts`
- `src/views/ProjectView.vue`
- `src/util/pageSwap.ts`
