---
type: Finding
title: Images no post shows stay in Storage
description: Replaced or removed images stay until the post is deleted, and one still uploading in the body when the post is deleted can be left for good.
work_item: tmp-blog
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-28T04:07:38Z }
---

# Images no post shows stay in Storage

## Finding

- An image is uploaded as soon as it is picked. Replacing or removing it, or cancelling its description prompt, leaves the file in Storage until the post is deleted.
- Delete waits for a cover upload but can't see a body upload: an image still uploading when the post is deleted can arrive after the folder was emptied and stay.
- Images of a new post that is never saved stay too; only Delete on that same editor address would remove them.

Readers see none of this. The owner pays for the stored files, and each stays readable by anyone who has its address ([[decisions/blog-image-access]]). The spec leaves cleaning up images removed from a body, or uploaded to a post never saved, out of scope.

## Evidence

Task 5's report: deleting a post while a body image is still uploading "can leave that image in Storage", and replaced, removed or cancelled images stay until the post is deleted. The run's ledger deferred it as a Minor ([the run's record](../../docs/plans/2026-11-03-blog.record.md)). `remove()` in `src/views/BlogEditor.vue` checks only the cover's upload. No review ran on this branch.

## Status

Open

## Sources

- `src/views/BlogEditor.vue`
- `src/components/PostEditor.vue`
- `src/util/postsManager.ts`
- `docs/specs/2026-11-03-blog.md`
