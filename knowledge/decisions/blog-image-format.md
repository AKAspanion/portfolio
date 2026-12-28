---
type: Decision
title: Blog images are WebP, or JPEG where the browser can't write WebP
description: Images are encoded as WebP in the browser before upload, and as JPEG on a white background where the browser gives no WebP, such as Safari.
status: draft
work_item: tmp-blog
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-28T04:07:38Z }
---

# Blog images are WebP, or JPEG where the browser can't write WebP

## Context

The spec asked for WebP only. Safari's canvas can't write it and gives a PNG instead ([WebKit bug 226950](https://bugs.webkit.org/show_bug.cgi?id=226950)), and the blog's goal is writing from any device, an iPhone included.

## Decision

`resizeImage()` asks for WebP and, when the answer isn't WebP, paints the canvas white and encodes JPEG. The file is named and typed after what was made, `.webp` or `.jpg`, and any other type is refused.

## Consequences

- Images from Safari are somewhat larger, and lose transparency.
- The fallback can go once Safari encodes WebP.
- It was not tried on a real Safari; the canvas is mocked in the tests.

## Assumed

Ruled during the build without asking the developer.

## Sources

- `src/util/resizeImage.ts`
- `src/util/postsManager.ts`
- `docs/specs/2026-11-03-blog.md`
