---
type: Finding
title: Forward after a quick Back opens a page at its end
description: Going Back during the page slide, then Forward, opens the page that was never shown at the old page's scroll position, such as the policy at its end.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# Forward after a quick Back opens a page at its end

## Finding

A reader follows the footer link to the policy, presses Back while the page is still sliding, then Forward. The policy opens at its end. The same happens after clicking the logo during the slide and then going Back. The page had never been shown, so what was remembered for it is the old page's position. It doesn't happen with reduced motion.

## Evidence

Fix-wave re-review (final-r1-reviewer), Minor 2, at `src/router/index.ts:96-110`: "A page the reader never saw is remembered at the old page's position." It measured the policy at its end at 1280 and 390 px, noted that the build before the fix did much the same, and suggested remembering when a navigation leaves before its page is in place and opening that entry at its top. The ledger deferred it: "Back within the 0.9 s slide, then Forward, opens the policy at its end".

## Status

Open

## Sources

- `src/router/index.ts`
- `src/App.vue`
