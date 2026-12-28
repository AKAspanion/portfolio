---
type: Feature
title: Project pages
description: A page per project at /projects/:slug with its facts, links, screenshot and an English article taken only from the project's repository; the visitor's language changes only the labels.
status: draft
work_item: tmp-project-pages
generated: { by: claude-code/claude-sonnet-5-6, at: 2026-12-23T06:55:27Z }
---

# Project pages

## What it does

Every project on the home page, fourteen in all, has a page of its own, so the site carries substantial content ([[requirements/project-pages]]). Top to bottom: the name, a one-line summary and a screenshot; year, status and technologies; links to the live site, source, store or package; the article; "More projects", with all the others and a link back to the home page's project grid; and the footer.

## Screens and routes

- `/projects/:slug` (route `project`, `src/views/ProjectView.vue`) matches only the slugs in `projectPages`, case included. Anything else is the 404 page ([[features/not-found-and-redirects]]).
- The home page's card for each of these projects links to its page, in the same tab ([[features/portfolio-home]]).

## Where the text and facts live

- Facts: `projectPages` in `src/projects.ts`.
- Articles: `src/content/projects/<slug>.md`, in Markdown, so the owner can edit them without touching code. `build/markdown.ts` turns each into HTML at build time, so no Markdown parser reaches the browser. `loadArticle()` in `src/articles.ts` fetches one; it is apart from the project list, which the blog's function also imports for the sitemap ([[apps/seo-function]]).
- Which files of each project's repository the claims come from, and the questions still open for the owner: `docs/project-page-questions.md`.

## Rules

- **Nothing is invented.** Every claim traces to a file, commit or decision in the project's repository. Motives, feelings and lessons are written only when the repository states them. A question the owner leaves unanswered leaves its sentence out.
- **Interview tasks and clients.** An article says that a project was an interview task but doesn't name the company, and names no client. Covers follow the same rule: the top of the Lens-n-Light and dog training screenshots is cropped off, because it showed a name and contact details.
- **What no longer works is said.** Where a live version is gone or broken, the article and the summary say so.
- **Numbers that change** (stars, downloads) are written loosely.
- **Nothing private or risky:** no account ids, keys, open security findings or users' data, even where a repository mentions them.
- **The owner approves every article**, in the pull request; merging publishes it. When the pages were written he had not yet approved them.
- **English only.** The article is marked `lang="en"`. A visitor's language changes only the labels around it.
- **The article is shown with `v-html`.** It is safe because the HTML comes from the repository's own files and raw HTML in Markdown is off.
- **Article images are local WebP files** under `public/`. The build reads each one's size and writes it into the HTML, so its space is held before it arrives or when it fails; a missing, remote or non-WebP image fails the build (`build/webp.ts`).
- **Links to other sites** in an article open in a new tab with `rel="noopener noreferrer"`.
- **A failed article.** Moving between pages, the page says it didn't load and offers to try again, and asks for no ads; a second failure while online reloads the page. On a direct load, the article already in the served HTML is kept: the app doesn't mount over it, so the page is as with JavaScript off.
- **Ads** are requested once the article is on screen ([[domain/ads-on-content-pages]]).

## History

- 2026-12-27: six projects had a page; now all fourteen do, and their old addresses no longer redirect home. See [Project pages with real content](../requirements/project-pages.md).

## Tests

`src/views/__tests__/ProjectView.spec.ts`, `src/__tests__/articles.spec.ts` (word counts, images, cards and links), `src/__tests__/projects.spec.ts`, `build/__tests__/markdown.spec.ts` and `e2e/projects.spec.ts` ([[quality/testing]]). How to add a page is under Pages in `README.md`.

## History

- 2026-12-28: the article was the site's only `v-html`; now a blog post's body is one too. See [Blog](blog.md).

## Sources

- `src/articles.ts`
- `src/views/ProjectView.vue`
- `src/components/SiteFooter.vue`
- `src/projects.ts`
- `src/router/index.ts`
- `src/main.ts`
- `build/markdown.ts`
- `build/webp.ts`
- `src/content/projects/flashcards.md`
- `src/content/projects/ui-neumorphism.md`
- `src/content/projects/dinos-adventure.md`
- `src/content/projects/task-manager.md`
- `src/content/projects/beautiful-weather.md`
- `src/content/projects/splitify.md`
- `src/content/projects/lens-n-light.md`
- `src/content/projects/video-chat-room.md`
- `src/content/projects/grocery-app.md`
- `src/content/projects/snake-game.md`
- `src/content/projects/notes-app.md`
- `src/content/projects/feature-phone.md`
- `src/content/projects/github-user-search.md`
- `src/content/projects/dog-training-website.md`
- `src/views/__tests__/ProjectView.spec.ts`
- `src/__tests__/articles.spec.ts`
- `src/__tests__/projects.spec.ts`
- `build/__tests__/markdown.spec.ts`
- `e2e/projects.spec.ts`
- `docs/project-page-questions.md`
- `docs/specs/2026-12-22-project-pages.md`
- `docs/specs/2026-12-27-more-project-pages.md`
- `README.md`
