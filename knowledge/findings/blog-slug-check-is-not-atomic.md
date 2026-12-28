---
type: Finding
title: Two saves at the same moment could give two posts one slug
description: The editor checks that a slug is free before it writes, not as part of the write, so saves made together could share a slug.
work_item: tmp-blog
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-28T04:07:38Z }
---

# Two saves at the same moment could give two posts one slug

## Finding

`savePost()` asks `slugTaken()` and then writes in a separate transaction, and the security rules can't check that a slug is unique. Two posts saved at the same moment, from two tabs or devices, could both take one slug. Once both are published, a reader at that address gets only one of them. With one writer this is unlikely.

## Evidence

Task 4's report: "`slugTaken()` runs before the write, because the web SDK can't query inside a transaction." The run's ledger deferred it as a Minor ([the run's record](../../docs/plans/2026-11-03-blog.record.md)). No review ran on this branch.

## Status

Open

## Sources

- `src/util/postsManager.ts`
- `firestore.rules`
- `src/posts.ts`
