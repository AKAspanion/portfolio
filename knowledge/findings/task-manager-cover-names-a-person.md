---
type: Finding
title: Task Manager's screenshot shows a task that names a person
description: The screenshot used as Task Manager's cover and card preview shows a task that names a person, and the owner hasn't been asked whether to publish it.
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# Task Manager's screenshot shows a task that names a person

## Finding

`public/images/ss/task.webp`, an existing file, is the cover on the Task Manager project page and the preview of its home card. It shows a task that names a person. `docs/project-page-questions.md` doesn't ask the owner about it.

## Evidence

Final review (final-reviewer), Minor 13, at `src/projects.ts`: Task Manager's cover is that file, it shows a task that names a person, "so the owner should decide on this one too. It isn't in `docs/project-page-questions.md`." The ledger deferred it, to ask the owner.

## Status

Open

## Sources

- `public/images/ss/task.webp`
- `src/projects.ts`
- `docs/project-page-questions.md`
