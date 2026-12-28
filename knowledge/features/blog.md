---
type: Feature
title: Blog
description: A public list at /blog and a page per post, and an owner-only manager at /blog/manage with a table of posts and a TipTap editor with image upload.
status: draft
work_item: tmp-blog
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-28T04:07:38Z }
---

# Blog

## What it does

Readers browse published posts and open one; the owner writes, publishes and deletes them on the live site. What must hold is in [[requirements/blog]]. The blog needs the owner's Firebase setup (`README.md`, "One-time setup for the blog", and [[operations/environment]]): a build without the `VITE_FIREBASE_*` values says "The blog isn't available right now" and requests nothing.

## Screens and routes

Routes `blog`, `blog-post`, `blog-manage` and `blog-editor` in `src/router/index.ts`, all lazy-loaded. The blog's pages are not prerendered; a direct load of a public one is filled by the function ([[apps/seo-function]]).

- `/blog` (`BlogList.vue`, cards from `PostCard.vue`): published posts, newest first, ten at a time with Load more. `?tag=` filters and offers "Show all posts". It has loading, empty, error (with Try again) and unavailable states.
- `/blog/:slug` (`BlogPost.vue`): title, dates, reading time, tags, cover and body, with Share and Back to blog. A missing post or a draft shows the not-found content under the same address. "Updated" shows only when the change is more than a day after publishing.
- `/blog/manage` (`BlogManage.vue`): sign-in, then every post, drafts included, last changed first, with Edit, View (published only), New post and Sign out.
- `/blog/manage/:id` (`BlogEditor.vue`, the body in `PostEditor.vue`): the post's fields and its actions.

## Rules

Reading:

- **The list is kept for the visit**, per tag, so Back from a post finds the same cards. A post published meanwhile shows after a reload.
- **A post written into the page** by the function (`#post-data`) is used without asking Firestore. It is read once; a later visit fetches.
- **Heads** are applied with `setHead()` (`src/util/head.ts`), from the same helpers as the function's (`src/util/seo.ts`). A tag filter is `noindex, follow`.
- **Share** uses the Web Share API, else copies the link, else shows the address.
- A post is in one language ([[decisions/blog-posts-single-language]]); the labels follow the site's.
- **Ads** follow [[domain/ads-on-content-pages]].

Signing in:

- Only the owner's verified Google account gets in ([[decisions/blog-owner-identity]]). Any other is signed out at once and told it can't manage the blog.
- Sign-in is by popup, by redirect when the popup is blocked; closing the popup says nothing.
- **A session Firebase refuses** (`permission-denied` or `unauthenticated`) signs the owner out and says the session ended. The editor's form is hidden, not removed, so what was typed is still there after signing in again. A write the rules refuse for a bad field reads the same way, because Firestore gives the same code.

Writing:

- **Nothing is written until the first Save.** New post only makes an id.
- **Save** keeps the post's status. **Publish** (drafts only) saves, then publishes; **Unpublish** makes it a draft again.
- **Slug.** It follows the title until the owner edits it, and is locked from the first publish, after unpublishing too. A slug another post has is refused.
- **Tags** are typed in one field, split on commas and spaces, lower-cased and de-duplicated.
- **Alt text** is required for the cover and for every image in the body; a caption is optional.
- **Videos** are added from the toolbar. A pasted YouTube address stays a link.
- **Images** are resized in the browser and uploaded to the post's folder ([[decisions/blog-image-format]]).
- **Unsaved changes** ask before leaving, on a route change and on unload.
- **Delete** asks first, deletes the post, then every image in its folder. If images can't be removed, the post is still gone and the manager says so.
- **Reads ask the server and writes are transactions**, so being offline is an error and never an empty list, a missing post or an editor that waits for ever (`src/util/postsManager.ts`).
- **Failures** show inline ("Couldn't save", "Couldn't upload the image" and so on), the editor keeps its content, and only a code is logged (`errorCode()` in `src/util/errorCode.ts`).

Known gaps: [[findings/deeply-nested-list-cannot-be-saved]], [[findings/unused-blog-images-stay-in-storage]], [[findings/storage-refusal-keeps-owner-signed-in]], [[findings/blog-slug-check-is-not-atomic]].

## Tests

The views', components', `useOwner`'s and `src/util/`'s specs, with Firebase mocked, and `e2e/blog.spec.ts`, which runs a build with no Firebase config ([[quality/testing]]). The rules are tested on the emulators ([[security/data-protection]]).

## Sources

- `src/router/index.ts`
- `src/views/BlogList.vue`
- `src/views/BlogPost.vue`
- `src/views/BlogManage.vue`
- `src/views/BlogEditor.vue`
- `src/components/PostCard.vue`
- `src/components/PostEditor.vue`
- `src/components/SignInPanel.vue`
- `src/composables/useOwner.ts`
- `src/posts.ts`
- `src/util/postsManager.ts`
- `src/util/resizeImage.ts`
- `src/util/renderPost.ts`
- `src/util/postSchema.ts`
- `src/util/slug.ts`
- `src/util/head.ts`
- `src/util/seo.ts`
- `src/util/errorCode.ts`
- `e2e/blog.spec.ts`
- `README.md`
- `docs/specs/2026-11-03-blog.md`
