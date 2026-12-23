# Project Pages Implementation Plan

**Status:** complete, commits 95271d8..c866fac, 2026-12-23. Record: [2026-12-22-project-pages.record.md](2026-12-22-project-pages.record.md)

> **For agentic workers:** REQUIRED SUB-SKILL: the project's workflow policy names the executor (`run.executor`): ga:feature-build-team by default, or ga:feature-build. Follow the policy and this plan's Checkpoints. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Six project pages at `/projects/<slug>`, an about section on the home page, and every public page's text in the HTML the site serves, so AdSense's reviewers and every crawler see real content.

**Architecture:** The site stays a static Vue single-page app on Firebase Hosting. A Vite plugin renders each public route to its own HTML file with Vue's server renderer at the end of `vite build`; the browser then starts the app fresh over that HTML, without hydrating. Articles are Markdown files turned into HTML by a second Vite plugin, and each page's head comes from one shared description used by the build and the browser.

**Tech Stack:** Vue 3, Vite 8, Vuetify 4, Pinia, Vue Router, vue-i18n and TypeScript (`package.json`), managed with pnpm; `markdown-it` as a new dev dependency; Vitest with jsdom; Playwright with axe; Firebase Hosting; GitHub Actions (`.github/workflows/ci.yml`, `.github/workflows/deploy.yml`), which need no change because the prerender runs inside `vite build`.

**Spec:** [docs/specs/2026-12-22-project-pages.md](../specs/2026-12-22-project-pages.md)

## Global Constraints

- The slugs are exactly `ui-neumorphism`, `dinos-adventure`, `flashcards`, `task-manager`, `beautiful-weather`, `splitify`.
- Interface text, the about section, the project cards and the menu exist in both English and Hindi. Articles, and the facts in `src/projects.ts`, are English only.
- Nothing invented: every claim about a project can be traced to a file, commit or decision in that project's public repository.
- No account ids, service accounts, keys, open security findings or users' data in any text.
- `markdown-it` never reaches the browser bundle: only files in `build/` import it.
- The article is the only `v-html`, and it comes only from the repository's own Markdown files.
- Every absolute URL of this site is built from `SITE_URL = 'https://spanion.in'` in `src/util/seo.ts`.
- `seo.ts` and `head.ts` keep the names and types in the blog's plan (`docs/plans/2026-11-03-blog.md`), so the blog extends them.
- Components and views use `<style scoped>` only; shared styles go in `src/styles/main.css`.
- Commit messages are plain sentences.

## Checkpoints

None during the run. Before anything is pushed, the owner reads the six articles and answers the questions Task 4 lists.

---

### Task 1: Foundation: app factory, page heads, Markdown, project facts and strings

**Files:**

- Modify: `package.json`, `pnpm-lock.yaml` (`markdown-it`, `@types/markdown-it` as dev dependencies)
- Create: `src/app.ts`, `src/projects.ts`, `src/util/seo.ts`, `src/util/head.ts`, `build/markdown.ts`
- Modify: `src/main.ts`, `src/router/index.ts`, `src/plugins/vuetify.ts`, `src/util/preferences.ts`, `src/content.ts`, `env.d.ts`, `vite.config.ts`
- Modify: `src/assets/i18n/en/lang.json`, `src/assets/i18n/hi/lang.json`
- Test: `src/util/__tests__/seo.spec.ts`, `src/util/__tests__/head.spec.ts`, `src/__tests__/projects.spec.ts`, `build/__tests__/markdown.spec.ts`, `src/__tests__/router.spec.ts`

**Interfaces:**

- Consumes: existing `useUiStore()`, `HomeView`, `routes`, `initialTheme()`, `initialLocale()`.
- Produces:

```ts
// src/app.ts
export interface Portfolio {
  app: App;
  router: Router;
  pinia: Pinia;
}
export function createPortfolio(history: RouterHistory): Portfolio; // a new app, router, store and Vuetify each call

// src/plugins/vuetify.ts
export default function makeVuetify(): ReturnType<typeof createVuetify>; // ssr: { clientWidth: 1280, clientHeight: 800 } when import.meta.env.SSR

// src/router/index.ts
export const legacyPaths: Record<string, string>; // old path -> new path
export const routes: RouteRecordRaw[];
export function makeRouter(history: RouterHistory): Router; // with today's afterEach and onError guards

// src/util/seo.ts
export const SITE_URL = 'https://spanion.in';
export const SITE_NAME = 'spanion.in';
export const AUTHOR_NAME = 'Ankit Kumar Pandit';
export const DEFAULT_IMAGE: { url: string; width: 512; height: 512 }; // `${SITE_URL}/images/logo/logo-512x512.webp`
export interface HeadTag {
  attr: 'name' | 'property';
  key: string;
  content: string;
}
export interface HeadMeta {
  title: string;
  description: string;
  canonical: string | null; // null on the 404 page
  robots: string | null;
  tags: HeadTag[];
  jsonLd: object[];
}
export function homeHead(): HeadMeta;
export function privacyHead(title: string): HeadMeta;
export function projectHead(project: ProjectPage): HeadMeta;
export function notFoundHead(): HeadMeta;
export function headHtml(meta: HeadMeta): string; // every value escaped; '<' in JSON-LD written as \u003c

// src/util/head.ts
export function setHead(meta: HeadMeta): () => void; // applies it to document.head, returns a restore

// src/projects.ts
export interface ProjectImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}
export interface ProjectLink {
  kind: 'live' | 'source' | 'play' | 'npm' | 'docs';
  url: string;
}
export interface ProjectPage {
  slug: string;
  name: string;
  summary: string; // one sentence, at most 160 characters
  year: number;
  status: 'active' | 'maintained' | 'archived';
  technologies: string[];
  links: ProjectLink[];
  cover: ProjectImage;
  published: string; // YYYY-MM-DD
  updated: string;
}
export const projectPages: ProjectPage[];
export function findProject(slug: string): ProjectPage | undefined;
export function loadArticle(slug: string): Promise<string>; // the article's HTML; rejects naming the slug when there is no file

// src/content.ts
export interface Project {
  name: string;
  img: string;
  link: string;
  icons: ProjectTag[];
  page?: string;
} // page: a ProjectPage slug

// build/markdown.ts
export function renderMarkdown(source: string): string;
export function markdown(): Plugin; // a .md import's default export is its HTML
```

`legacyPaths` maps `/home`, `/about`, `/experience`, `/projects`, `/contact` and `/exp` to `/`; `/projects/ui-nuemorphism` to `/projects/ui-neumorphism`; `/projects/flash-cards` to `/projects/flashcards`; and `/projects/lens-n-light`, `/projects/notes-app`, `/projects/feature-phone`, `/projects/video-chat-room`, `/projects/snake-game` and `/projects/dog-training-startup` to `/`. The `/projects/:id` catch-all redirect goes.

New string keys, in both languages: `about.title`, `about.body`, `nav-privacy`, and under `project`: `live`, `source`, `play`, `npm`, `docs`, `year`, `status`, `technologies`, `status-active`, `status-maintained`, `status-archived`, `more`, `back`, `read`, `load-failed` ("This page didn't load."), `retry` ("Try again"). `privacy.sections.ads.body` starts "The home page and the project pages show ads from Google AdSense." in place of "The home page shows ads from Google AdSense."

**Spec:**

- §Pages: "Any other `/projects/:slug` is a 404."
- §Content: "Raw HTML in Markdown is off. Links to other sites get `target="_blank"` and `rel="noopener noreferrer"`."
- §Titles, descriptions and previews: "`src/util/head.ts` applies it in the browser and restores the previous one on leave."
- §Titles, descriptions and previews: "A project page's JSON-LD is an `Article` with the owner as author, plus a `BreadcrumbList`. Its preview image is its screenshot."
- §The home page: "about 120 words in English and Hindi, saying who he is, where he works, and what he builds. Facts come only from `experience.json`, the skills list and the repositories."

**Knowledge:** `project/architecture`: `createPortfolio()` in `src/app.ts` builds the app for both the browser and the build. `features/not-found-and-redirects`: old project addresses go to their matching page or home, and any other `/projects/<slug>` is a 404. `data/model`: project pages are typed in `src/projects.ts` with their articles in `src/content/projects/`.

**Acceptance:**

- Given Markdown holding `<script>alert(1)</script>`, when it is rendered, then the output shows it as text and holds no `<script>` element.
- Given a link to `https://example.com`, when it is rendered, then it has `target="_blank"` and `rel="noopener noreferrer"`; given a link to `/privacy`, then it has neither.
- Given a link to `javascript:alert(1)`, when it is rendered, then no `href` holds it.
- Given `projectHead()` for `flashcards`, then the canonical is `https://spanion.in/projects/flashcards`, the title is `Flashcards — Ankit Kumar Pandit`, `og:type` is `article`, and the JSON-LD types are `Article` and `BreadcrumbList` in that order.
- Given a description holding `"><script>`, when `headHtml()` writes it, then the output holds no unescaped quote or tag from it; given JSON-LD holding `</script>`, then the output holds no `</script>` before its own closing tag.
- Given a page with a title, description and canonical link, when `setHead()` runs and its restore is called, then all three are as before, and any tag it added is gone.
- Given `notFoundHead()`, when it is applied, then `robots` is `noindex` and there is no canonical link until it is restored.
- Given `findProject('nope')` or `findProject('constructor')`, then the answer is `undefined`.
- Given `loadArticle('nope')`, then it rejects with a message holding `nope`.
- Every summary in `projectPages` is at most 160 characters, every link is `https://`, and the slugs are the six in Global Constraints.
- Given each key of `legacyPaths`, when the router goes there, then it lands on the mapped path; given `/projects/anything-else`, then it lands on `not-found`.

- [x] **Step 1: Add the dependencies** with `pnpm add -D markdown-it @types/markdown-it`, and create each module in Interfaces with its real signature and an empty result
- [x] **Step 2: Write the failing tests** for each Acceptance case
- [x] **Step 3: Run them to verify they fail**

Run: `pnpm exec vitest run src/util/__tests__/seo.spec.ts src/util/__tests__/head.spec.ts src/__tests__/projects.spec.ts build/__tests__/markdown.spec.ts src/__tests__/router.spec.ts`
Expected: FAIL on the assertions

- [x] **Step 4: Implement to the Interfaces**, add the strings to both language files, and make `src/main.ts` start the app from `createPortfolio(createWebHistory())` with its behaviour unchanged
- [x] **Step 5: Run them to verify they pass**

Run: `pnpm exec vitest run src/util/__tests__/seo.spec.ts src/util/__tests__/head.spec.ts src/__tests__/projects.spec.ts build/__tests__/markdown.spec.ts src/__tests__/router.spec.ts`
Expected: PASS

- [x] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml src/app.ts src/projects.ts src/util/seo.ts src/util/head.ts build/markdown.ts src/main.ts src/router/index.ts src/plugins/vuetify.ts src/util/preferences.ts src/content.ts env.d.ts vite.config.ts src/assets/i18n/en/lang.json src/assets/i18n/hi/lang.json src/util/__tests__/seo.spec.ts src/util/__tests__/head.spec.ts src/__tests__/projects.spec.ts build/__tests__/markdown.spec.ts src/__tests__/router.spec.ts
git commit -m "Add the shared page heads, Markdown articles and project facts the project pages are built from."
```

---

### Task 2: Real HTML for every page, and Hosting that answers 404

**Files:**

- Create: `build/prerender.ts`, `src/entry-server.ts`
- Modify: `vite.config.ts`, `index.html`, `firebase.json`, `src/main.ts`, `src/styles/main.css`
- Modify: `src/App.vue`, `src/components/MaskText.vue`, `src/components/CursorAnimated.vue`, `src/stores/ui.ts`, `src/views/NavMenu.vue`, `src/views/NotFound.vue`, `src/views/PrivacyPolicy.vue`
- Delete: `public/sitemap.xml`
- Test: `build/__tests__/prerender.spec.ts`, `src/__tests__/entryServer.spec.ts`, `src/__tests__/hosting.spec.ts`, `src/views/__tests__/NotFound.spec.ts`, `src/views/__tests__/PrivacyPolicy.spec.ts`

**Interfaces:**

- Consumes: `createPortfolio()`, `legacyPaths`, `projectPages`, `HeadMeta`, `headHtml()`, `setHead()`, `homeHead()`, `privacyHead()`, `projectHead()`, `notFoundHead()` (Task 1); existing `adsense()`.
- Produces:

```ts
// src/entry-server.ts
export interface RenderedPage {
  html: string;
  head: HeadMeta;
}
export interface PublicPage {
  path: string;
  file: string;
  updated: string | null;
}
export const publicPages: PublicPage[]; // '/', '/privacy' and each project page
export function render(path: string): Promise<RenderedPage>;

// build/prerender.ts
export function fillShell(
  shell: string,
  page: { html: string; head: string; stylesheets: string[] },
): string;
export function sitemapXml(
  pages: { path: string; updated: string | null }[],
): string;
export function prerender(): Plugin; // apply: 'build'; writes the files when the browser build closes
```

After the browser build, the plugin builds `src/entry-server.ts` for Node into a temporary folder it deletes afterwards, and writes into `dist/`: `index.html`, `privacy.html`, `projects/<slug>.html` for each project, `404.html`, `app.html` (the empty shell with `noindex` between the markers) and `sitemap.xml`. Each file links the stylesheets of its route's own chunk. The nested build does not run the plugin again.

`index.html` keeps its head tags between `<!-- seo:start -->` and `<!-- seo:end -->`, loses its `<noscript>` message, and gains an inline script that adds the class `js-loading` to `<html>`. `main.css` hides `#app` under that class. The class goes when the app mounts, when the app's script fails to load, or after 4 seconds.

`firebase.json`: `cleanUrls: true`, `trailingSlash: false`, a `301` redirect for each entry of `legacyPaths`, and no rewrite of `**`.

While rendering (`import.meta.env.SSR`): `MaskText` shows its text, the ui store starts with `loaded` true, the host name in the menu is `spanion.in`, and the custom cursor is not rendered. `App.vue` adds `about` to the sections the phone header bar takes its colour from.

**Spec:**

- §Real HTML for every page: "The app starts fresh over the HTML; it doesn't hydrate."
- §Real HTML for every page: "If the app fails to load, or hasn't mounted after 4 seconds, the HTML is shown. With JavaScript off it shows at once."
- §Real HTML for every page: "A page that fails to render fails the build, naming the route. So does one whose HTML lacks its own `<h1>`."
- §Hosting: "Hosting then answers unknown paths with `404.html` and a `404` status."
- §Hosting: "The sitemap is generated at build time from the list of public routes, with each project's updated date."

**Tags:** failure-paths

**Knowledge:** `decisions/prerendered-pages` (new): public pages are rendered to HTML at build time and the app starts over them without hydrating, because theme, language and screen size are known only in the browser. `integrations/firebase-hosting`: clean URLs, `301` redirects for old addresses, and a real `404` page in place of the catch-all rewrite. `features/privacy-policy` and `features/not-found-and-redirects`: their heads come from `src/util/seo.ts`.

**Acceptance:**

- Given `render('/')`, then the HTML holds the text "PROJECTS", "GeekyAnts" and "ANKIT KUMAR", and no element holding them is styled `opacity:0`.
- Given `render('/privacy')`, then the HTML holds "Who runs this site" and the head's canonical is `https://spanion.in/privacy`.
- Given `render('/does-not-exist')`, then the HTML holds "404" and the head's `robots` is `noindex`.
- Given two calls of `render()` in a row, then the second holds nothing of the first page.
- Given a shell without both `seo` markers or without an empty `#app`, when `fillShell()` runs, then it throws, naming what is missing.
- Given article text holding `$&` and `$1`, when `fillShell()` runs, then the output holds them unchanged.
- Given a route whose render throws, when the build runs, then it fails with a message holding that route's path; given rendered HTML with no `<h1`, then it fails the same way.
- Given the public pages, when `sitemapXml()` runs, then it lists eight addresses starting `https://spanion.in/`, and a project's entry has its `updated` date as `lastmod`.
- `firebase.json` has a `301` redirect for every key of `legacyPaths` with the same destination, `cleanUrls` true, and no rewrite whose source is `**`.
- The 404 page and the privacy policy keep passing their existing tests.

- [x] **Step 1: Write the failing tests** for each Acceptance case, with the modules created with their real signatures first
- [x] **Step 2: Run them to verify they fail**

Run: `pnpm exec vitest run build/__tests__/prerender.spec.ts src/__tests__/entryServer.spec.ts src/__tests__/hosting.spec.ts src/views/__tests__/NotFound.spec.ts src/views/__tests__/PrivacyPolicy.spec.ts`
Expected: FAIL on the assertions

- [x] **Step 3: Implement to the Interfaces**
- [x] **Step 4: Run them to verify they pass**

Run: `pnpm exec vitest run build/__tests__/prerender.spec.ts src/__tests__/entryServer.spec.ts src/__tests__/hosting.spec.ts src/views/__tests__/NotFound.spec.ts src/views/__tests__/PrivacyPolicy.spec.ts`
Expected: PASS

- [x] **Step 5: Commit**

```bash
git add build/prerender.ts src/entry-server.ts vite.config.ts index.html firebase.json src/main.ts src/styles/main.css src/App.vue src/components/MaskText.vue src/components/CursorAnimated.vue src/stores/ui.ts src/views/NavMenu.vue src/views/NotFound.vue src/views/PrivacyPolicy.vue public/sitemap.xml build/__tests__/prerender.spec.ts src/__tests__/entryServer.spec.ts src/__tests__/hosting.spec.ts src/views/__tests__/NotFound.spec.ts src/views/__tests__/PrivacyPolicy.spec.ts
git commit -m "Render every public page to its own HTML at build time, and answer unknown addresses with a real 404."
```

---

### Task 3: The project page, the about section and the home page's links

**Files:**

- Create: `src/views/ProjectView.vue`, `src/components/SiteFooter.vue`
- Modify: `src/views/HomeView.vue`, `src/router/index.ts`, `src/assets/json/en/nav.json`, `src/assets/json/hi/nav.json`, `src/icons.ts`
- Test: `src/views/__tests__/ProjectView.spec.ts`, `src/components/__tests__/SiteFooter.spec.ts`, `src/views/__tests__/HomeView.spec.ts`, `src/__tests__/content.spec.ts`

**Interfaces:**

- Consumes: `findProject()`, `loadArticle()`, `projectPages`, `ProjectPage`, `projectHead()`, `setHead()`, `Project.page`, the new string keys (Task 1); existing `loadAds()`, `NotFound.vue`, `useUiStore()`, `HoverText.vue`.
- Produces:

```ts
// src/router/index.ts
{ path: '/projects/:slug', name: 'project', component: () => import('@/views/ProjectView.vue') }
```

An unknown slug never reaches `ProjectView`: the route matches only the six slugs, so anything else falls to `not-found`. `ProjectView` loads its article during setup, so the build's render waits for it.

`SiteFooter` holds the copyright line and the privacy link. The home page, the project pages and nothing else show it. A home card with `page` links to `/projects/<page>` in the same tab; the others keep linking out. The about section has the id `about`, sits between `home` and `projects`, and gets a menu item in both languages.

**Spec:**

- §A project page: "The article element carries `lang="en"`."
- §A project page: "links to the other five, then a link back to `/#projects`."
- §The home page: "**Project cards** for the six link to their own page, in the same tab. The others keep linking out."
- §Ads: "a project page requests ads once its article has rendered."
- §What can go wrong: "Its alt text shows. Its size is reserved, so the text doesn't jump"
- §What can go wrong: "The page says so and offers to try again. No ads are requested"

**Tags:** screen, failure-paths

**Knowledge:** `features/project-pages` (new): what a project page shows, where its text and facts live, and that a visitor's language changes only its labels. `features/portfolio-home`: the about section, cards that lead to project pages, and the privacy link in the footer. `domain/ads-on-content-pages`: a project page requests ads once its article has rendered. `decisions/consent-and-privacy-policy`: the policy is linked from the footer.

**Acceptance:**

- Given `/projects/flashcards`, when it opens, then it shows one `<h1>` "Flashcards", the summary, the cover with its alt text, `width` and `height`, and the article inside `<article lang="en">`.
- Given the same page, then its source link points at `https://github.com/AKAspanion/flash-cards` with `target="_blank"` and `rel="noopener noreferrer"`.
- Given the same page, then "More projects" lists the other five and not Flashcards, and a link leads to `/#projects`.
- Given a move from one project page to another, then the heading, article, title and canonical all change to the new project.
- Given the article has not loaded yet, then ads are not requested; once it has rendered, they are requested once.
- Given the article fails to load, then the page says "This page didn't load.", offers "Try again", and requests no ads.
- Given `/projects/nope`, then the route is `not-found`.
- Given the site in Hindi, then the labels are in Hindi and the article still carries `lang="en"`.
- Given the home page, then `#about` comes after `#home` and before `#projects`, and the footer links to `/privacy`.
- Given a card with `page`, then its link is `/projects/<page>` with no `target`; given one without, then it opens its site in a new tab.
- Every menu item points at one of `home`, `about`, `projects`, `skills`, `experience`, `contact`.

- [x] **Step 1: Write the failing tests** for each Acceptance case, with `loadArticle` stubbed
- [x] **Step 2: Run them to verify they fail**

Run: `pnpm exec vitest run src/views/__tests__/ProjectView.spec.ts src/components/__tests__/SiteFooter.spec.ts src/views/__tests__/HomeView.spec.ts src/__tests__/content.spec.ts`
Expected: FAIL on the assertions

- [x] **Step 3: Implement to the Interfaces**, following `src/views/PrivacyPolicy.vue` for the reading width, theme and spacing
- [x] **Step 4: Run them to verify they pass**

Run: `pnpm exec vitest run src/views/__tests__/ProjectView.spec.ts src/components/__tests__/SiteFooter.spec.ts src/views/__tests__/HomeView.spec.ts src/__tests__/content.spec.ts`
Expected: PASS

- [x] **Step 5: Commit**

```bash
git add src/views/ProjectView.vue src/components/SiteFooter.vue src/views/HomeView.vue src/router/index.ts src/assets/json/en/nav.json src/assets/json/hi/nav.json src/icons.ts src/views/__tests__/ProjectView.spec.ts src/components/__tests__/SiteFooter.spec.ts src/views/__tests__/HomeView.spec.ts src/__tests__/content.spec.ts
git commit -m "Add the project page and the about section, and link the privacy policy from the footer."
```

---

### Task 4: The six articles, their images and the corrected project cards

The spec's author writes this task directly, not a subagent: it has read the repositories, and the text is what this work is for.

**Files:**

- Create: `src/content/projects/ui-neumorphism.md`, `src/content/projects/dinos-adventure.md`, `src/content/projects/flashcards.md`, `src/content/projects/task-manager.md`, `src/content/projects/beautiful-weather.md`, `src/content/projects/splitify.md`
- Create: `public/images/splitify.webp`, `public/images/ss/splitify.webp`, `public/images/projects/dinos-adventure-levels.webp`, `public/images/projects/dinos-adventure-boss.webp`
- Modify: `public/images/ss/weather.webp`, `src/projects.ts` (facts only), `src/assets/json/en/projects.json`, `src/assets/json/hi/projects.json`
- Create: `docs/project-page-questions.md`
- Test: `src/__tests__/articles.spec.ts`

**Interfaces:**

- Consumes: `projectPages`, `ProjectPage`, `renderMarkdown()`, `Project.page` (Task 1).
- Produces: one article for each slug, starting at `##` because the page owns the `<h1>`.

The Splitify images are captures of its public screens. The Dino images are the repository's own screenshots, converted to WebP.

`docs/project-page-questions.md` lists at most three questions per project for the owner, and for each article the repository files its claims come from.

**Spec:**

- §Goal: "Six project pages of about 600 to 900 words each, true to the repositories they describe and approved by the owner."
- §The text: "Motives, feelings and lessons are written only when the repository states them."
- §The text: "An unanswered one leaves its sentence out. It never becomes a guess."
- §The home page: "**Splitify** becomes the 14th card. It isn't on the site today."

**Knowledge:** `features/project-pages`: the text rules, that nothing is invented and the owner approves every article.

**Acceptance:**

- Every slug has an article of 600 to 900 words, with at least three `##` headings and no `#` heading.
- No two articles share a sentence of eight words or more.
- No article holds an email address, `iam.gserviceaccount.com`, `ca-pub-` or `AIza`.
- Every image a project page or article names exists in `public/`, and its `width` and `height` in `src/projects.ts` match the file.
- `projects.json` has 14 cards in each language. The six with a `page` name a slug in `projectPages`.
- The Grocery card links to `https://github.com/AKAspanion/react-native-grocery`, Video Chat to `https://spanion-video-chat.onrender.com/`, and no card links to `herokuapp.com`, `expo.io` or `spanion.flutterweather.xyz`.

- [x] **Step 1: Write the failing tests** for each Acceptance case
- [x] **Step 2: Run them to verify they fail**

Run: `pnpm exec vitest run src/__tests__/articles.spec.ts`
Expected: FAIL on the assertions

- [x] **Step 3: Write the articles, images, cards and questions**, checking each claim against its repository
- [x] **Step 4: Run them to verify they pass**

Run: `pnpm exec vitest run src/__tests__/articles.spec.ts`
Expected: PASS

- [x] **Step 5: Commit**

```bash
git add src/content/projects/ui-neumorphism.md src/content/projects/dinos-adventure.md src/content/projects/flashcards.md src/content/projects/task-manager.md src/content/projects/beautiful-weather.md src/content/projects/splitify.md public/images/splitify.webp public/images/ss/splitify.webp public/images/ss/weather.webp public/images/projects/dinos-adventure-levels.webp public/images/projects/dinos-adventure-boss.webp src/projects.ts src/assets/json/en/projects.json src/assets/json/hi/projects.json docs/project-page-questions.md src/__tests__/articles.spec.ts
git commit -m "Write the six project articles and correct the project cards' links."
```

---

### Task 5: End-to-end tests, the Hosting check and the blog's updated documents

**Files:**

- Create: `e2e/projects.spec.ts`
- Modify: `e2e/site.spec.ts`
- Modify: `docs/specs/2026-11-03-blog.md`, `docs/plans/2026-11-03-blog.md`, `README.md`

**Interfaces:**

- Consumes: `prerender()` and the files it writes (Task 2); `ProjectView` and the `project` route (Task 3); the six articles (Task 4).
- Produces: nothing later tasks use.

The blog's documents change where the spec's **What this changes in the blog spec** says, and use pnpm in place of npm.

**Spec:**

- §Testing: "a project page with JavaScript off, from a home card and directly; ads only after the article; no serious accessibility violations; the home intro unchanged."
- §Testing: "**On the Hosting emulator:** clean URLs, redirects and the `404` status, which Vite's preview server can't show."

**Knowledge:** `quality/testing`: project pages are tested with JavaScript off, and Hosting's redirects and `404` on the emulator. `decisions/blog-seo-function`: the function's shell is `https://spanion.in/app.html`.

**Acceptance:**

- Given JavaScript is off, when `/projects/flashcards` opens, then the heading and the article's last paragraph are visible, styled at the page's reading width.
- Given JavaScript is off, when `/` opens, then the about section and all 14 project names are visible.
- Given each public page's HTML as served, then it holds that page's own title, canonical link and `<h1>`, and a project page holds at least 500 words.
- Given the home page, when a card with a page is followed, then the project page opens in the same tab and its title changes; Back returns to the home title.
- Given a project page, then no ad request happens before the article shows, and exactly one after.
- Given `/projects/nope`, then the 404 page shows with `noindex`, no canonical link and no ad request.
- Given a project page at both screen sizes, then axe reports no serious or critical violation.
- Given the app's script is blocked, when `/` opens, then the page's text is visible within 5 seconds.
- On the Hosting emulator: `/projects/flashcards` answers `200`; `/projects/flashcards.html` answers `301` to it; `/about` answers `301` to `/`; `/projects/nope` and `/does-not-exist` answer `404`; `/ads.txt` answers `200`.

- [x] **Step 1: Write the end-to-end tests** for each Acceptance case but the emulator's
- [x] **Step 2: Build, then run the new file**

Run: `pnpm exec vite build && pnpm run test:e2e e2e/projects.spec.ts`
Expected: PASS. Where one fails, fix the code it points at, not the test

- [x] **Step 3: Check the Hosting emulator** with `pnpm dlx firebase-tools@15.34.2 emulators:exec --only hosting --project demo-portfolio` and a request for each address in the last case
- [x] **Step 4: Update the blog's spec and plan, and the README**
- [x] **Step 5: Commit**

```bash
git add e2e/projects.spec.ts e2e/site.spec.ts docs/specs/2026-11-03-blog.md docs/plans/2026-11-03-blog.md README.md
git commit -m "Test the project pages end to end, and bring the blog's spec and plan in line with them."
```
