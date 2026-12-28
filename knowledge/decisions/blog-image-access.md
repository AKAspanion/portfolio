---
type: Decision
title: Anyone may open a blog image, only the owner may list them
description: storage.rules lets anyone get an image by its address, but only the owner list a post's folder, so knowing a post's id doesn't reveal a draft's images.
status: draft
work_item: tmp-blog
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-28T04:07:38Z }
---

# Anyone may open a blog image, only the owner may list them

## Context

Readers load images without signing in. A plain public read would also let anyone who knows a post's id list its folder, a draft's included. Deleting a post needs the owner to list it.

## Decision

Under `blog/<postId>/`, `get` is open to all and `list` is the owner's only.

## Consequences

- A draft's image can be opened by anyone who has its unguessable address. That is accepted.
- Writes are the owner's, limited to images under the size cap in `storage.rules`.

## Assumed

Ruled during the build without asking the developer.

## Sources

- `storage.rules`
- `rules/__tests__/storage.spec.ts`
- `src/util/postsManager.ts`
