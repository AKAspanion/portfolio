---
type: Finding
title: A list nested four or more levels deep can't be saved
description: Firestore refuses a post whose body nests a list four levels or more, and the editor only says it couldn't save.
work_item: tmp-blog
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-28T04:07:38Z }
---

# A list nested four or more levels deep can't be saved

## Finding

The editor lets the owner indent a list as far as they like. The body is stored as nested maps and arrays, which Firestore limits in depth, so a list four or more levels deep is refused with `invalid-argument`. The owner sees "Couldn't save", with nothing saying why, and Publish fails the same way. The text stays in the editor, and flattening the list lets it save.

## Evidence

Tried in the emulators during the build, with the manager's own write code and the rules together: lists nested one to three levels saved, four and five were refused. The run's ledger notes it, and the Task 4 report had predicted it from the depth limit ([the run's record](../../docs/plans/2026-11-03-blog.record.md)). Other deep nesting, such as quotes inside quotes, was not tried. `validateDraft()` in `src/util/postsManager.ts` doesn't check depth. No review ran on this branch.

## Status

Open

## Sources

- `src/util/postsManager.ts`
- `src/util/postSchema.ts`
- `src/views/BlogEditor.vue`
