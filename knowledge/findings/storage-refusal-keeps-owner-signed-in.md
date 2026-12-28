---
type: Finding
title: An upload Storage refuses doesn't end the session
description: When Storage refuses an image upload, the editor says it couldn't upload the image and doesn't ask the owner to sign in again.
work_item: tmp-blog
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-28T04:07:38Z }
---

# An upload Storage refuses doesn't end the session

## Finding

A refused write to Firestore signs the owner out and says the session ended. A refused upload, `storage/unauthorized` or `storage/unauthenticated`, only shows "Couldn't upload the image", and trying again fails the same way until the owner signs out and in, or saves and is refused there.

## Evidence

Task 5's report: a Storage refusal "shows \"Couldn't upload the image\" and doesn't sign out: `upload-error` carries no cause." The run's ledger deferred it as a Minor ([the run's record](../../docs/plans/2026-11-03-blog.record.md)). `sessionEnded()` in `src/util/errorCode.ts` matches only `permission-denied` and `unauthenticated`, and neither upload's `catch` calls it. No review ran on this branch.

## Status

Open

## Sources

- `src/util/errorCode.ts`
- `src/views/BlogEditor.vue`
- `src/components/PostEditor.vue`
