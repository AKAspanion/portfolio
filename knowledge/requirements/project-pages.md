---
type: Requirement
title: Project pages with real content
description: After AdSense rejected the site for low value content and screens without publisher content, it must serve substantial, original project pages as real HTML, with no dead links and a real 404.
status: draft
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# Project pages with real content

## Why

AdSense rejected `spanion.in` for "low value content" and "screens without publisher content". The site held little text, and a crawler that doesn't run JavaScript saw almost none of it.

## What must hold

- Six project pages of about 600 to 900 words each, true to the repositories they describe and approved by the owner ([[features/project-pages]]).
- Every public page's full text is in its served HTML before any JavaScript runs ([[decisions/prerendered-pages]]).
- No dead links on the home page.
- An unknown URL answers with a `404` status.

AdSense approval itself is not a success measure: Google decides it, and also asks for audience interest, which this work can't create.

## What was agreed

- Project pages come first, then the blog ([[requirements/blog]]).
- The text is drafted from the owner's public repositories, then corrected by the owner.
- Project pages are in English only. The interface text around them, the about section, the project cards and the menu stay in both languages ([[domain/locale-parity]]).
- There is no project list page: the home page's project grid is the list.

## Assumed

The developer approved the spec on 2026-12-22, as its status line records. This concept restates it, and was not confirmed by them separately.

## Sources

- `docs/specs/2026-12-22-project-pages.md`
- `docs/plans/2026-12-22-project-pages.md`
