---
type: Finding
title: The menu button shows where it does nothing
description: The built HTML includes the menu button, which does nothing with JavaScript off, or when an article fails on a direct load and the app doesn't mount.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# The menu button shows where it does nothing

## Finding

`src/App.vue` leaves the scroll progress ring and social links out of the prerendered HTML because they need JavaScript, but renders `MenuHamburger`. A reader of the static page sees a button that does nothing: with JavaScript off or blocked, and on a direct load of a project page whose article chunk fails, where `src/main.ts` keeps the served HTML and doesn't mount.

## Evidence

Final review (final-reviewer), Minor 11: "`src/components/MenuHamburger.vue`, rendered from `src/App.vue`: the menu button shows with JavaScript off, where it does nothing. The comment in `App.vue` says controls that need JavaScript are left out." The fix wave's report added that keeping the article on a failed direct load made it "reachable one more way". The ledger deferred it: "The menu button shows with JavaScript off, where it does nothing".

## Status

Open

## Sources

- `src/App.vue`
- `src/components/MenuHamburger.vue`
- `src/main.ts`
