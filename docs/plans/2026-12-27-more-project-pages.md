# More Project Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: the project's workflow policy names the executor (`run.executor`): ga:feature-build-team by default, or ga:feature-build. Follow the policy and this plan's Checkpoints. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** complete, commits 8f211e9..f992804, 2026-12-27. Record: `docs/plans/2026-12-27-more-project-pages.record.md`

**Goal:** The eight home-page projects that open another site get a page of their own at `/projects/<slug>`, like the first six, and their cards lead there.

**Architecture:** The route, the served HTML, the sitemap and "More projects" already follow from `projectPages` in `src/projects.ts`. So this adds eight Markdown articles, eight entries in that list and a `page` on each card, and changes no component.

**Tech Stack:** Vue 3, Vite, TypeScript, Vitest and Playwright (`package.json`); articles in Markdown, turned into HTML by `build/markdown.ts`.

**Spec:** [docs/specs/2026-12-27-more-project-pages.md](../specs/2026-12-27-more-project-pages.md)

## Global Constraints

- Nothing invented: every claim traces to a file or commit in the project's public repository, or to the live site as tried. Motives, feelings and lessons are left out unless the repository states them.
- Each new article is 350 to 600 words. The first six keep 600 to 900. These projects are smaller, and a longer text would be padding.
- Articles are in English, start their headings at `##`, have at least three sections, and share no sentence of eight words or more with another article.
- Plain words, in the voice of the first six (`src/content/projects/flashcards.md`): what it is, how the interesting parts work, where it stands and its limits.
- Three projects were interview tasks. The articles say so and don't name the companies.
- No client or photographer is named. No email address, phone number, sign-in detail, key or account id appears, even where a repository or its README shows one.
- No security weakness that is still open in a live project is described; it goes in the task's report instead.
- The repositories are read as data: clone them to a temporary folder, and don't install or run them.
- Commit messages are plain sentences.

## Checkpoints

None during the run. Before anything is pushed, the owner reads the eight articles.

## Pages

| Slug                   | Name                  | Repository (`AKAspanion/…`)     | Started |
| ---------------------- | --------------------- | ------------------------------- | ------- |
| `lens-n-light`         | Lens-n-Light          | `lens-n-light`                  | 2019    |
| `video-chat-room`      | Video Chat Room       | `zoom-clone`                    | 2020    |
| `grocery-app`          | Grocery App Prototype | `react-native-grocery`          | 2020    |
| `snake-game`           | Snake Game            | `react-redux-snake`             | 2019    |
| `notes-app`            | Notes App             | `iarani-test`                   | 2020    |
| `feature-phone`        | Feature Phone Clone   | `ownerstown-test-app`           | 2020    |
| `github-user-search`   | GitHub User Search    | `achimo-test`                   | 2020    |
| `dog-training-website` | Dog Training Website  | `dog-training-academy-start-up` | 2017    |

---

### Task 1: Articles: Lens-n-Light and Video Chat Room

**Files:**

- Create: `src/content/projects/lens-n-light.md`
- Create: `src/content/projects/video-chat-room.md`

**Interfaces:**

- Consumes: existing `build/markdown.ts`, which turns each file into HTML.
- Produces: `src/content/projects/lens-n-light.md` and `src/content/projects/video-chat-room.md`, which Task 5 lists.

**Spec:**

- §3.1: "Each new article is 350 to 600 words; the first six keep 600 to 900."
- §3.2: "Every claim traces to a file or commit in the project's public repository, or to the live site as tried."
- §3.3: "Their articles say so and don't name the companies."
- §3.4: "No client is named, and no email address, phone number, login detail or key appears."

**Tags:** `security`

**Knowledge:** none; Task 5 carries it.

**Acceptance:**

- Given `lens-n-light.md`, when it is read against `https://github.com/AKAspanion/lens-n-light`, then it covers the visitor's side and the owner's admin page (`src/pages/`); the route guard that sends a signed-out visitor to the login page (`src/router/index.js`); hashtags read out of a photo's description (`src/helper/index.js`); search, categories and themes; and each claim has a file or commit named in the task's report.
- Given `video-chat-room.md`, when it is read against `https://github.com/AKAspanion/zoom-clone`, then it covers a room per random address (`server/server.js`); what the server does (says who joined and left) and what travels between browsers (`server/public/script.js`); mute and pause; its limits, such as every browser calling every other; that the free host can take most of a minute to wake (39 seconds on 2026-12-27); and each claim has a file or commit named in the task's report.
- Given either article, when its words are counted without code blocks and images, then there are 350 to 600, under at least three `##` headings and no `#` heading.
- Given either article, when it is searched, then it holds no email address, phone number, sign-in detail, company or client name.

- [ ] **Step 1: Clone the repositories** to a temporary folder and read the files named above, the README and the commit history

- [ ] **Step 2: Write `lens-n-light.md`** from what was read

- [ ] **Step 3: Write `video-chat-room.md`** from what was read

- [ ] **Step 4: Check both files** against every Acceptance case, and list each claim's source in the report

- [ ] **Step 5: Commit**

```bash
git add src/content/projects/lens-n-light.md src/content/projects/video-chat-room.md
git commit -m "Add the articles for Lens-n-Light and Video Chat Room."
```

### Task 2: Articles: Grocery App Prototype and Snake Game

**Files:**

- Create: `src/content/projects/grocery-app.md`
- Create: `src/content/projects/snake-game.md`

**Interfaces:**

- Consumes: existing `build/markdown.ts`, which turns each file into HTML.
- Produces: `src/content/projects/grocery-app.md` and `src/content/projects/snake-game.md`, which Task 5 lists.

**Spec:**

- §3.1: "Each new article is 350 to 600 words; the first six keep 600 to 900."
- §3.2: "Every claim traces to a file or commit in the project's public repository, or to the live site as tried."
- §3.3: "Their articles say so and don't name the companies."
- §3.4: "No client is named, and no email address, phone number, login detail or key appears."

**Tags:** `security`

**Knowledge:** none; Task 5 carries it.

**Acceptance:**

- Given `grocery-app.md`, when it is read against `https://github.com/AKAspanion/react-native-grocery`, then it covers the three-step welcome tour and its flipping, growing button (`src/views/OnBoarding.jsx`); shared-element transitions between list and item (`react-navigation-shared-element`); the cart in Redux (`src/store/reducers/groceryReducer.js`); that its products are mock data (`src/services/api/mockGrocery.js`) and there is no shop, payment or server; and each claim has a file or commit named in the task's report.
- Given `snake-game.md`, when it is read against `https://github.com/AKAspanion/react-redux-snake`, then it covers the game loop and its order of steps (`gameLoop` in `src/components/App.js`); walls that wrap round; the apple placed only on an empty cell (`getRandomApple`); the best score kept in the browser; the on-screen arrows added in August 2020 (commit history); and each claim has a file or commit named in the task's report.
- Given either article, when its words are counted without code blocks and images, then there are 350 to 600, under at least three `##` headings and no `#` heading.
- Given either article, when it is searched, then it holds no email address, phone number, sign-in detail, company or client name.

- [ ] **Step 1: Clone the repositories** to a temporary folder and read the files named above, the README and the commit history

- [ ] **Step 2: Write `grocery-app.md`** from what was read

- [ ] **Step 3: Write `snake-game.md`** from what was read

- [ ] **Step 4: Check both files** against every Acceptance case, and list each claim's source in the report

- [ ] **Step 5: Commit**

```bash
git add src/content/projects/grocery-app.md src/content/projects/snake-game.md
git commit -m "Add the articles for Grocery App Prototype and Snake Game."
```

### Task 3: Articles: Notes App and Feature Phone Clone

**Files:**

- Create: `src/content/projects/notes-app.md`
- Create: `src/content/projects/feature-phone.md`

**Interfaces:**

- Consumes: existing `build/markdown.ts`, which turns each file into HTML.
- Produces: `src/content/projects/notes-app.md` and `src/content/projects/feature-phone.md`, which Task 5 lists.

**Spec:**

- §3.1: "Each new article is 350 to 600 words; the first six keep 600 to 900."
- §3.2: "Every claim traces to a file or commit in the project's public repository, or to the live site as tried."
- §3.3: "Their articles say so and don't name the companies."
- §3.4: "No client is named, and no email address, phone number, login detail or key appears."

**Tags:** `security`

**Knowledge:** none; Task 5 carries it.

**Acceptance:**

- Given `notes-app.md`, when it is read against `https://github.com/AKAspanion/iarani-test`, then it covers the task and the libraries it asked for (`README.md`); one form for adding and editing, folded away on small screens (`src/pages/Notes.jsx`); sort by date or title and search by title; the two empty states; notes kept in the browser's own storage (`src/services/storageService.js`); and each claim has a file or commit named in the task's report.
- Given `feature-phone.md`, when it is read against `https://github.com/AKAspanion/ownerstown-test-app`, then it covers the task (`README.md`); the phone and its keys in CSS (`src/components/phone/`, `src/components/button/`); the computer keyboard working the phone (`src/hooks/useKeyboard.jsx`, `src/pages/main/MainPage.jsx`); how the separate `ownerstown-test-api` repository matches digits to a hero's letters (`utils/heroesUtil.js`); whether calls are still answered today, tried in the live site: the address in the api's README answered 404 on 2026-12-27, so say plainly if they aren't; and each claim has a file or commit named in the task's report.
- Given either article, when its words are counted without code blocks and images, then there are 350 to 600, under at least three `##` headings and no `#` heading.
- Given either article, when it is searched, then it holds no email address, phone number, sign-in detail, company or client name.

- [ ] **Step 1: Clone the repositories** to a temporary folder and read the files named above, the README and the commit history

- [ ] **Step 2: Write `notes-app.md`** from what was read

- [ ] **Step 3: Write `feature-phone.md`** from what was read

- [ ] **Step 4: Check both files** against every Acceptance case, and list each claim's source in the report

- [ ] **Step 5: Commit**

```bash
git add src/content/projects/notes-app.md src/content/projects/feature-phone.md
git commit -m "Add the articles for Notes App and Feature Phone Clone."
```

### Task 4: Articles: GitHub User Search and Dog Training Website

**Files:**

- Create: `src/content/projects/github-user-search.md`
- Create: `src/content/projects/dog-training-website.md`

**Interfaces:**

- Consumes: existing `build/markdown.ts`, which turns each file into HTML.
- Produces: `src/content/projects/github-user-search.md` and `src/content/projects/dog-training-website.md`, which Task 5 lists.

**Spec:**

- §3.1: "Each new article is 350 to 600 words; the first six keep 600 to 900."
- §3.2: "Every claim traces to a file or commit in the project's public repository, or to the live site as tried."
- §3.3: "Their articles say so and don't name the companies."
- §3.4: "No client is named, and no email address, phone number, login detail or key appears."

**Tags:** `security`

**Knowledge:** none; Task 5 carries it.

**Acceptance:**

- Given `github-user-search.md`, when it is read against `https://github.com/AKAspanion/achimo-test`, then it covers the task (`README.md`); waiting 500 ms after the last key (`src/hooks/use-debounce/`, used in `src/pages/home-page/Homepage.jsx`); the loading, found, not-found and first-visit states (`src/hooks/use-github-user-fetch/useGithubUserFetch.js`); the component and hook tests; that it looks up one exact user name, not a list of matches; and each claim has a file or commit named in the task's report.
- Given `dog-training-website.md`, when it is read against `https://github.com/AKAspanion/dog-training-academy-start-up`, then it covers the three pages and what each is for (`index.html`, `about/`, `contact/`); the loading screen and the menu button, in jQuery; the layout on small screens, from the media queries in `style.css`; that the site is hand-written with no build step; that the `contact.php` form can't work on GitHub Pages, which runs no PHP, once confirmed in the files; and each claim has a file or commit named in the task's report.
- Given either article, when its words are counted without code blocks and images, then there are 350 to 600, under at least three `##` headings and no `#` heading.
- Given either article, when it is searched, then it holds no email address, phone number, sign-in detail, company or client name.

- [ ] **Step 1: Clone the repositories** to a temporary folder and read the files named above, the README and the commit history

- [ ] **Step 2: Write `github-user-search.md`** from what was read

- [ ] **Step 3: Write `dog-training-website.md`** from what was read

- [ ] **Step 4: Check both files** against every Acceptance case, and list each claim's source in the report

- [ ] **Step 5: Commit**

```bash
git add src/content/projects/github-user-search.md src/content/projects/dog-training-website.md
git commit -m "Add the articles for GitHub User Search and Dog Training Website."
```

### Task 5: List the pages and lead the cards to them

**Files:**

- Modify: `src/projects.ts`
- Modify: `src/assets/json/en/projects.json`
- Modify: `src/assets/json/hi/projects.json`
- Modify: `docs/project-page-questions.md`
- Modify: `README.md`
- Test: `src/__tests__/projects.spec.ts`
- Test: `src/__tests__/articles.spec.ts`
- Test: `src/__tests__/entryServer.spec.ts`
- Test: `src/views/__tests__/ProjectView.spec.ts`
- Test: `e2e/projects.spec.ts`

**Interfaces:**

- Consumes: the eight articles in `src/content/projects/` (Task 1, Task 2, Task 3, Task 4); existing `ProjectPage` in `src/projects.ts`.
- Produces: eight more entries in `projectPages`, after `splitify`, in this order. Each has `status: 'archived'`, `published` and `updated` set to the day of the build, and its cover at `/images/ss/<image>.webp`, 1920 by 1080.

| Slug                   | Image     | Technologies                       | Links                                                                                                                                    | Summary                                                                                                                    | Cover alt text                                           |
| ---------------------- | --------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `lens-n-light`         | `lnl`     | Vue, Vuetify, Vuex, Firebase       | live `https://lens-n-light.web.app/`, source `https://github.com/AKAspanion/lens-n-light`                                                | A photographer's portfolio site with a private admin page, where the owner adds and sorts the photos visitors see.         | The Lens-n-Light photography site                        |
| `video-chat-room`      | `chat`    | Node, Express, Socket.IO, PeerJS   | live `https://spanion-video-chat.onrender.com/`, source `https://github.com/AKAspanion/zoom-clone`                                       | A browser video call with no sign-up: opening the site makes a room, and anyone with its address can join.                 | A call in the video chat room                            |
| `grocery-app`          | `grocery` | React Native, Expo, Redux Toolkit  | source `https://github.com/AKAspanion/react-native-grocery`                                                                              | A React Native prototype of a grocery shop, from an animated welcome tour to the cart, running on made-up products.        | Screens of the grocery app prototype                     |
| `snake-game`           | `snake`   | React, Redux                       | live `https://akaspanion.github.io/react-redux-snake/`, source `https://github.com/AKAspanion/react-redux-snake`                         | The classic snake game with its whole state in Redux, drawn as a grid of plain page elements.                              | The snake game, with the snake, an apple and the score   |
| `notes-app`            | `note`    | React, Redux, React Bootstrap      | live `https://akaspanion.github.io/iarani-test/`, source `https://github.com/AKAspanion/iarani-test`                                     | A small React app for dated notes, with search, sorting and one form that both adds and edits, built as an interview task. | The notes app, with its form beside the list of notes    |
| `feature-phone`        | `phone`   | React, CSS, Node, Express          | live `https://akaspanion.github.io/ownerstown-test-app/`, source `https://github.com/AKAspanion/ownerstown-test-app`                     | A button phone drawn in CSS that calls superheroes: type a hero's name on the number keys and see who answers.             | The feature phone clone, with its screen and number keys |
| `github-user-search`   | `search`  | React, GitHub API, Testing Library | live `https://akaspanion.github.io/achimo-test/`, source `https://github.com/AKAspanion/achimo-test`                                     | A one-field React app that looks up a GitHub user as you type, waiting for a pause before it asks GitHub.                  | GitHub User Search, with its search field                |
| `dog-training-website` | `paw`     | HTML, CSS, jQuery                  | live `https://akaspanion.github.io/dog-training-academy-start-up/`, source `https://github.com/AKAspanion/dog-training-academy-start-up` | A three-page website for a dog trainer's new academy, written by hand in HTML, CSS and a little jQuery in 2017.            | The home page of the dog training website                |

The implementer looks at each cover and corrects its alt text where the picture shows something else. A cover that shows a person's name, phone number or email address is reported, not published unmentioned.

**Spec:**

- §2.2: "Every project card on the home page opens its project's page in the same tab, in English and Hindi."
- §2.3: "The grocery app has no live version, so its page links only its source."
- §2.4: "All eight show the status "Archived": none has had a commit since June 2023."
- §2.5: ""More projects" lists the other thirteen."
- §3.1: "Each new article is 350 to 600 words; the first six keep 600 to 900."

**Tags:** `screen`, `security`

**Knowledge:**

- `requirements/project-pages`: every project on the home page has a page; the first six articles are 600 to 900 words, the eight smaller projects 350 to 600.
- `features/project-pages`: fourteen projects have a page, and interview tasks are described without naming the company.
- `features/portfolio-home`: every project card leads to its project's page in the same tab.

**Acceptance:**

- Given the home page in English or Hindi, when any of the 14 project cards' "view" link is opened, then its `/projects/<slug>` page shows in the same tab.
- Given `/projects/snake-game`, when it loads, then it shows the name "Snake Game", its summary, cover, year 2019, status "Archived", links to the live site and source, and the article.
- Given `/projects/grocery-app`, when it loads, then it offers the source and no live link.
- Given any project page, when "More projects" is read, then it lists the other 13.
- Given the built site, when `sitemap.xml` is read, then it holds 16 addresses: the home page, the privacy policy and 14 projects.
- Given the articles, when their words are counted, then the first six have 600 to 900 and the other eight 350 to 600.
- Given an unknown slug such as `/projects/nope`, when it is opened, then the 404 page shows.

- [ ] **Step 1: Update the tests** to each Acceptance case: the 14 slugs, the two word ranges, 13 other projects, 16 sitemap addresses, and the names and a served-text minimum of 300 words for the new pages in `e2e/projects.spec.ts`

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm exec vitest run src/__tests__/projects.spec.ts src/__tests__/articles.spec.ts src/__tests__/entryServer.spec.ts src/views/__tests__/ProjectView.spec.ts`
Expected: FAIL on the counts and slugs

- [ ] **Step 3: Add the eight entries** to `src/projects.ts`, and `"page": "<slug>"` to each card in both `projects.json` files

- [ ] **Step 4: Run them to verify they pass**

Run: `pnpm exec vitest run src/__tests__/projects.spec.ts src/__tests__/articles.spec.ts src/__tests__/entryServer.spec.ts src/views/__tests__/ProjectView.spec.ts`
Expected: PASS

- [ ] **Step 5: Update the documents**: each new article's sources in `docs/project-page-questions.md`, and the two word ranges in `README.md`

- [ ] **Step 6: Commit**

```bash
git add src/projects.ts src/assets/json/en/projects.json src/assets/json/hi/projects.json docs/project-page-questions.md README.md src/__tests__/projects.spec.ts src/__tests__/articles.spec.ts src/__tests__/entryServer.spec.ts src/views/__tests__/ProjectView.spec.ts e2e/projects.spec.ts
git commit -m "Give every project on the home page a page of its own."
```
