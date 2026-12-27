# [spanion.in](https://spanion.in/)

My personal/portfolio website.

See the production site [here](https://spanion.in/).
[_If the above link is broken go [here](https://spanion-portfolio.web.app/)_.]

Built with Vue 3, Vite, Vuetify, Pinia, Vue Router and vue-i18n (English and Hindi), in TypeScript.

## Run locally

Needs Node.js 24 (see `.nvmrc`).

```bash
git clone https://github.com/AKAspanion/portfolio.git
cd portfolio
cp .env.example .env   # then fill in the values
pnpm install
pnpm run dev
```

## Configuration

Settings live in `.env`, which is not committed. `.env.example` lists them:

| Variable              | Purpose                                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_ADSENSE_CLIENT` | AdSense publisher ID (`ca-pub-…`). Adds the AdSense meta tag, generates `ads.txt` and `app-ads.txt` (AdMob's, for the Android app) and loads ads. Leave empty for no ads. |

## Pages

`pnpm run build` writes the text of every public page into its own HTML file in `dist/`, so it can be read before any JavaScript runs: the home page, the privacy policy and one page per project. It also writes `404.html` for unknown addresses, `app.html` (the app with no page content) and `sitemap.xml`.

To add a project page:

1. Add the project to `projectPages` in `src/projects.ts`: its slug, facts, links, cover image (a file under `public/`, with its real width and height) and dates.
2. Write the article in `src/content/projects/<slug>.md`, starting its headings at `##`.
3. Set `"page": "<slug>"` on the project's card in both `src/assets/json/en/projects.json` and `src/assets/json/hi/projects.json`, adding the card if there isn't one.
4. Update the tests that list the projects: `src/__tests__/projects.spec.ts`, `src/__tests__/articles.spec.ts` (which also holds the first six articles to 600–900 words and every other one to 350–600) and `e2e/projects.spec.ts`.

The route, the built HTML and the sitemap entry follow from the list.

## Scripts

| Command               | What it does                                           |
| --------------------- | ------------------------------------------------------ |
| `pnpm run dev`        | Dev server with hot reload                             |
| `pnpm run build`      | Type-check, build into `dist/` and write each page     |
| `pnpm run preview`    | Serve the production build locally                     |
| `pnpm run lint`       | ESLint and Prettier checks (`pnpm run format` fixes)   |
| `pnpm run type-check` | TypeScript checks                                      |
| `pnpm test`           | Unit and component tests (Vitest)                      |
| `pnpm run test:e2e`   | End-to-end tests (Playwright) against the build        |
| `pnpm run deploy`     | Build and deploy to Firebase Hosting from your machine |

Before the first end-to-end run, install the browser: `pnpm exec playwright install chromium`.

## CI/CD

GitHub Actions, in the same layout as [flash-cards](https://github.com/AKAspanion/flash-cards):

- **`ci.yml`**: on every pull request, runs lint, type-check, unit tests, the production build and a dependency audit, then the Playwright end-to-end suite.
- **`deploy.yml`**: on every push to `master` (or run by hand), runs the full CI suite and then deploys to Firebase Hosting.
- **`codeql.yml`**: CodeQL code scanning on pull requests, pushes to `master` and weekly.
- **Dependabot**: grouped weekly update PRs for npm packages and GitHub Actions.

Deploys need, under Settings > Secrets and variables > Actions:

| Name                       | Kind     | Value                                                     |
| -------------------------- | -------- | --------------------------------------------------------- |
| `FIREBASE_SERVICE_ACCOUNT` | Secret   | JSON key of a service account with Firebase Hosting Admin |
| `FIREBASE_PROJECT_ID`      | Variable | `spanion-portfolio`                                       |
| `VITE_ADSENSE_CLIENT`      | Variable | The AdSense publisher ID (`ca-pub-…`)                     |
| `APP_URL`                  | Variable | Optional: `https://spanion.in`, shown on deployments      |

The deploy job stops with an error naming any setting that is missing.
