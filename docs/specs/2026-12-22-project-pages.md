# Project pages

- **Date:** 2026-12-22
- **Work item:** tmp-project-pages
- **Status:** approved 2026-12-22
- **Followed by:** the blog, already specified in [2026-11-03-blog.md](2026-11-03-blog.md). **What this changes in the blog spec** lists the lines this work moves.

## Goal

AdSense rejected `spanion.in` for "low value content" and "screens without publisher content". The site holds about 133 words on the home page, and a crawler that doesn't run JavaScript sees one sentence.

This work gives the site substantial, original pages about real projects, and puts every page's text in the HTML that is served.

Success means:

- Six project pages of about 600 to 900 words each, true to the repositories they describe and approved by the owner.
- Every public page's full text is in its served HTML before any JavaScript runs.
- No dead links on the home page.
- An unknown URL answers with a real `404` status.

AdSense approval itself is not a success measure: Google decides it, and also asks for audience interest, which this work can't create.

## What was agreed

| Topic     | Agreed                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Order     | Project pages first, then the blog                                        |
| Text      | Drafted from the owner's public repositories, then corrected by the owner |
| Language  | Project pages in English only                                             |
| Rendering | Real HTML for every page, made at build time                              |
| Also      | An about section, and fixes for the dead project links                    |

## Out of scope

- Hindi versions of the project pages.
- A project list page. The home page's project grid is the list.
- The blog's screens, function and Firestore.
- Redesigning the home page.

## Pages

| Path              | Route       | Built HTML               | Indexed | Ads                         |
| ----------------- | ----------- | ------------------------ | ------- | --------------------------- |
| `/`               | `home`      | `index.html`             | yes     | after its content, as today |
| `/projects/:slug` | `project`   | `projects/<slug>.html`   | yes     | after its article renders   |
| `/privacy`        | `privacy`   | `privacy.html`           | yes     | never, as today             |
| any other path    | `not-found` | `404.html`, status `404` | no      | never                       |

The six slugs: `ui-neumorphism`, `dinos-adventure`, `flashcards`, `task-manager`, `beautiful-weather`, `splitify`.

The old addresses keep working, now as `301` redirects from Hosting as well as in the router:

- The old section URLs (`/home`, `/about`, `/experience`, `/projects`, `/contact`, `/exp`) go to the home page.
- The nine project addresses the 2023 site knew go to the matching page where there is one (`/projects/ui-nuemorphism`, `/projects/flash-cards`), and to the home page otherwise (`lens-n-light`, `notes-app`, `feature-phone`, `video-chat-room`, `snake-game`, `dog-training-startup`). `/projects/task-manager` is a page now.

Any other `/projects/:slug` is a 404. This narrows [features/not-found-and-redirects](../../knowledge/features/not-found-and-redirects.md), which sends every `/projects/:id` home.

### A project page

Top to bottom:

1. The project's name, one line on what it is, and its screenshot.
2. Facts: year started, status, technologies.
3. Links: live site, source, and the Play Store where there is one.
4. The article, with its own headings and one or two more images where the repository has them.
5. "More projects": links to the other five, then a link back to `/#projects`.

It uses the site's theme, type scale and controls, and reads at a comfortable width like `/privacy`. The article element carries `lang="en"`. Labels such as "Source code" and "More projects" are UI strings in both languages.

### The home page

- **About section**, between the intro and the projects: about 120 words in English and Hindi, saying who he is, where he works, and what he builds. Facts come only from `experience.json`, the skills list and the repositories. The menu gets an **About** item.
- **Project cards** for the six link to their own page, in the same tab. The others keep linking out.
- **Splitify** becomes the 14th card. It isn't on the site today.
- **Links fixed:**

  | Card              | Today                                              | Becomes                                              |
  | ----------------- | -------------------------------------------------- | ---------------------------------------------------- |
  | Grocery           | 404                                                | `https://github.com/AKAspanion/react-native-grocery` |
  | Video chat room   | 404                                                | `https://spanion-video-chat.onrender.com/`           |
  | Beautiful Weather | The old Play listing, which no longer gets updates | Its project page, which links `in.spanion.weather`   |

- **Privacy link** in the footer of every page. Today the policy is deliberately unlinked. See **Decision for the owner**.

## The text

Each article answers the same questions, in whatever order suits it: what it is and who it is for, how it works, the hardest or most interesting decision, what went wrong or was given up, and what state it is in now.

| Page              | What it can say, all from the public repositories                                                                                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ui-neumorphism    | Started May 2020; 50+ React components; theming by CSS variables alone; what removing `findDOMNode` in React 19 broke, and the `ref` contract that replaced it in 2.0                                             |
| Dino's Adventure  | A canvas platformer in plain JavaScript; 30 levels, five bosses; a generator whose every level is checked for reachability with the player's own jump physics; AI-designed worlds shared as a few KB of JSON      |
| Flashcards        | Built 2019, rebuilt 2026; SM-2 chosen over FSRS and why; one function through which all shared card text must pass to be safe                                                                                     |
| Task Manager      | A 2019 Vue 2 app rebuilt; reminders an hour before a task; why Google sign-in is a redirect and never a popup inside an Android web app; why calendar export is a file and not a feed                             |
| Beautiful Weather | Flutter; four weather services with automatic failover; the lost signing key that forced a new listing; keeping a discontinued animation library alive; 678 widget frames converted to WebP to save only 0.13 MB  |
| Splitify          | Reducing a group's debts to the fewest payments; computing balances in the browser; adding expenses offline and handling the ones the server refuses; moving from a server and MySQL to a static site on Firebase |

Rules for the text:

- **Nothing invented.** Every claim can be traced to a file, commit or decision in the project's repository. Motives, feelings and lessons are written only when the repository states them.
- **The owner fills the gaps.** The build hands over at most three questions per project, such as "What made you start this?". An unanswered one leaves its sentence out. It never becomes a guess.
- **Numbers that change** (stars, downloads) are written loosely, such as "more than 600 stars on GitHub".
- **Nothing private or risky:** no account ids, service accounts, keys, open security findings or users' data, even where a repository mentions them.
- **The owner approves each article** in the pull request. Merging publishes it.

## How it works

### Content

- `src/content/projects/<slug>.md` holds each article in Markdown, so the owner can edit it without touching code.
- `src/projects.ts` holds the typed facts: slug, name, summary, year, status, technologies, links, images with alt text, and the published and updated dates.
- `build/markdown.ts`, a Vite plugin, turns a `.md` import into HTML at build time with `markdown-it` (a dev dependency, so none of it reaches the browser). Raw HTML in Markdown is off. Links to other sites get `target="_blank"` and `rel="noopener noreferrer"`.
- `ProjectView.vue` shows it with `v-html`. That is safe here because the source is the repository's own files, never a visitor's input. A comment there says so.

### Real HTML for every page

`build/prerender.ts`, a Vite plugin, runs after the normal build. It builds the app once more for Node, renders each public route with Vue's server renderer, and writes one HTML file per route. It runs inside `vite build`, so every existing command and workflow keeps working.

Two other ways were weighed:

- **Opening each page in a headless browser and saving it** needs Chromium in the deploy job, and saves the home page mid-animation with its text still hidden.
- **Moving to a framework such as Nuxt** solves it fully, but rewrites a working site.

Details:

- **Rendering is in English and the light theme.** Visitors who chose Hindi or dark see their choice once the app starts, as today.
- **The app starts fresh over the HTML; it doesn't hydrate.** Theme, language and screen size are only known in the browser, so hydrating would mismatch.
- **No flash.** A small inline script marks the page while the app loads, and the HTML is kept invisible until it mounts, so the intro looks as it does today. If the app fails to load, or hasn't mounted after 4 seconds, the HTML is shown. With JavaScript off it shows at once.
- **Browser-only code** that runs while rendering moves into `onMounted` or gets a guard: `NavMenu.vue`, `CursorAnimated.vue`, `NotFound.vue`, `PrivacyPolicy.vue`, `App.vue`, `preferences.ts`.
- **A page that fails to render fails the build**, naming the route. So does one whose HTML lacks its own `<h1>`.

### Titles, descriptions and previews

- `src/util/seo.ts` describes a page's head: title, description, canonical link, Open Graph, Twitter and JSON-LD. `src/util/head.ts` applies it in the browser and restores the previous one on leave.
- The prerender writes the same tags between `<!-- seo:start -->` and `<!-- seo:end -->` in `index.html`.
- These are the names the blog spec already uses, so the blog extends them.
- A project page's JSON-LD is an `Article` with the owner as author, plus a `BreadcrumbList`. Its preview image is its screenshot.
- `PrivacyPolicy.vue` and `NotFound.vue` move to `head.ts` in place of their own copies of this logic.

### Hosting

- `cleanUrls` is on, so `/projects/flashcards` serves `projects/flashcards.html`.
- The rewrite of every path to `/index.html` goes. Hosting then answers unknown paths with `404.html` and a `404` status.
- The build also writes `app.html`, the shell with no page content, for the blog to use. It carries `noindex` between the `seo` markers, which the blog's function replaces.
- The sitemap is generated at build time from the list of public routes, with each project's updated date. `public/sitemap.xml` goes.

### Ads

[domain/ads-on-content-pages](../../knowledge/domain/ads-on-content-pages.md) gains one line: a project page requests ads once its article has rendered. The privacy page and the 404 stay without them.

### Languages

[domain/locale-parity](../../knowledge/domain/locale-parity.md) still holds for everything it covers today: interface text, the about section, the project cards and the menu. The project articles are outside it, because they live in Markdown and not in the content lists, as the blog's posts will.

## What can go wrong

| Case                                              | What happens                                                       |
| ------------------------------------------------- | ------------------------------------------------------------------ |
| Unknown project slug                              | `404` status and the not-found page, with `noindex` and no ads     |
| A slug with odd characters, such as `%E0`         | The same. The slug is only compared with the known list            |
| JavaScript off, blocked or failing                | The page's full text is readable                                   |
| An image fails to load                            | Its alt text shows. Its size is reserved, so the text doesn't jump |
| Back from the home page to a 404                  | The page reloads without ads, as today                             |
| An article doesn't load when moving between pages | The page says so and offers to try again. No ads are requested     |
| A project's article file is missing               | The build fails and names the slug                                 |

## Testing

- **Unit:** the Markdown plugin (raw HTML stays text, outside links are safe), `seo.ts`, `head.ts` restoring the previous head, every project's images and links, the router.
- **Build output:** each public route's file holds its title, canonical link, `<h1>` and at least 500 words for a project page.
- **End to end:** a project page with JavaScript off, from a home card and directly; ads only after the article; no serious accessibility violations; the home intro unchanged.
- **On the Hosting emulator:** clean URLs, redirects and the `404` status, which Vite's preview server can't show.

Per the project's workflow, the full test and end-to-end runs happen when the owner asks. CI runs them on the pull request.

## What this changes in the blog spec

The blog spec was written for a site with one `index.html`. After this work:

- Its function fetches the shell from `https://spanion.in/app.html`. `index.html` then holds the home page's text, which must not appear inside a post.
- `/blog/manage` and `/blog/manage/**` rewrite to `/app.html`.
- `functions/src/sitemap.ts` adds the six project pages to its fixed list, and the build stops writing `sitemap.xml`.
- `src/util/seo.ts` and `src/util/head.ts` already exist and are extended.

Those lines are updated in the blog spec as part of this work, so the blog's plan starts from the truth.

## Decision for the owner

**Link the privacy policy from the footer?** The current rule keeps it unlinked: visitors reach it only through Google's consent message. Recommended: **yes**. A site that shows ads and collects consent is expected to have an easy-to-find policy, and a reviewer looks for one. Approving this spec approves the link. Say so if you'd rather keep it unlinked.

## After it ships

1. Correct the articles and answer the questions before merging.
2. In Google Search Console, submit `https://spanion.in/sitemap.xml` and ask for each new page to be indexed.
3. Request the AdSense review only once the pages show as indexed.
4. Build the blog and publish several posts.
