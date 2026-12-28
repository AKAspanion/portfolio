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

| Variable                                                                                                                                 | Purpose                                                                                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_ADSENSE_CLIENT`                                                                                                                    | AdSense publisher ID (`ca-pub-…`). Adds the AdSense meta tag, generates `ads.txt` and `app-ads.txt` (AdMob's, for the Android app) and loads ads. Leave empty for no ads.                                  |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_APP_ID` | The blog's Firebase web config, from the Firebase console > Project settings > Your apps. It is public: the security rules protect the data. While any of them is empty, the blog says it isn't available. |

## Pages

`pnpm run build` writes the text of every public page into its own HTML file in `dist/`, so it can be read before any JavaScript runs: the home page, the privacy policy and one page per project. It also writes `404.html` for unknown addresses and `app.html` (the app with no page content).

The blog's pages, its feed (`/blog/rss.xml`) and `/sitemap.xml` come from the Cloud Function in `functions/`, which fills `app.html` with each post from Firestore. Vite's servers don't run it.

To add a project page:

1. Add the project to `projectPages` in `src/projects.ts`: its slug, facts, links, cover image (a file under `public/`, with its real width and height) and dates.
2. Write the article in `src/content/projects/<slug>.md`, starting its headings at `##`.
3. Set `"page": "<slug>"` on the project's card in both `src/assets/json/en/projects.json` and `src/assets/json/hi/projects.json`, adding the card if there isn't one.
4. Update the tests that list the projects: `src/__tests__/projects.spec.ts`, `src/__tests__/articles.spec.ts` (which also holds the first six articles to 600–900 words and every other one to 350–600) and `e2e/projects.spec.ts`.

The route, the built HTML and the sitemap entry follow from the list.

## Scripts

| Command                     | What it does                                                            |
| --------------------------- | ----------------------------------------------------------------------- |
| `pnpm run dev`              | Dev server with hot reload                                              |
| `pnpm run build`            | Type-check, build into `dist/` and write each page                      |
| `pnpm run preview`          | Serve the production build locally                                      |
| `pnpm run lint`             | ESLint and Prettier checks (`pnpm run format` fixes)                    |
| `pnpm run type-check`       | TypeScript checks                                                       |
| `pnpm test`                 | Unit and component tests (Vitest)                                       |
| `pnpm run test:rules`       | Security rules tests on the Firebase emulators (needs Java 21 or newer) |
| `pnpm run test:e2e`         | End-to-end tests (Playwright) against the build                         |
| `pnpm run build:functions`  | Bundle the blog's function into `functions/lib/`                        |
| `pnpm run deploy`           | Build and deploy to Firebase Hosting from your machine                  |
| `pnpm run deploy:functions` | Bundle and deploy the blog's function from your machine                 |

`functions/` is a package of its own. Install it before linting, type-checking, testing or deploying: `pnpm -C functions install --frozen-lockfile`.

Before the first end-to-end run, install the browser: `pnpm exec playwright install chromium`.

## CI/CD

GitHub Actions, in the same layout as [flash-cards](https://github.com/AKAspanion/flash-cards):

- **`ci.yml`**: on every pull request, runs lint, type-check, unit tests, the security rules tests, the production build, the function's bundle and a dependency audit, then the Playwright end-to-end suite.
- **`deploy.yml`**: on every push to `master` (or run by hand), runs the full CI suite, deploys the blog's function, the security rules and the Firestore indexes, and then deploys to Firebase Hosting. If the first of these fails, Hosting isn't deployed and the live site stays as it was.
- **`codeql.yml`**: CodeQL code scanning on pull requests, pushes to `master` and weekly.
- **Dependabot**: grouped weekly update PRs for npm packages (the site's and the function's) and GitHub Actions.

Deploys need, under Settings > Secrets and variables > Actions:

| Name                           | Kind     | Value                                                                              |
| ------------------------------ | -------- | ---------------------------------------------------------------------------------- |
| `FIREBASE_SERVICE_ACCOUNT`     | Secret   | JSON key of a service account with the [roles below](#one-time-setup-for-the-blog) |
| `FIREBASE_PROJECT_ID`          | Variable | `spanion-portfolio`                                                                |
| `VITE_ADSENSE_CLIENT`          | Variable | The AdSense publisher ID (`ca-pub-…`)                                              |
| `VITE_FIREBASE_API_KEY`        | Variable | `apiKey` in the Firebase web config                                                |
| `VITE_FIREBASE_AUTH_DOMAIN`    | Variable | `spanion.in` (see [step 3](#one-time-setup-for-the-blog))                          |
| `VITE_FIREBASE_PROJECT_ID`     | Variable | `projectId` in the Firebase web config                                             |
| `VITE_FIREBASE_STORAGE_BUCKET` | Variable | `storageBucket` in the Firebase web config                                         |
| `VITE_FIREBASE_APP_ID`         | Variable | `appId` in the Firebase web config                                                 |
| `APP_URL`                      | Variable | Optional: `https://spanion.in`, shown on deployments                               |

The deploy job stops with an error naming any setting that is missing.

### One-time setup for the blog

Do this **before merging the blog**: the merge deploys it, and that deploy fails without it. The project must be on the Blaze plan.

1. In the Firebase console, under Authentication > Sign-in method, enable the **Google** provider.
2. Under Authentication > Settings > Authorized domains, check that `spanion.in` is listed.
3. Sign in through the site's own domain: use `spanion.in` as `VITE_FIREBASE_AUTH_DOMAIN`, not the default `<project>.firebaseapp.com`. In the Google Cloud console, under APIs & Services > Credentials, open the web OAuth client and add `https://spanion.in/__/auth/handler` to its authorised redirect URIs and `https://spanion.in` to its authorised JavaScript origins. Sign-in by redirect, which the manager falls back to when a popup is blocked, fails in browsers that block third-party storage when the auth domain is another site ([Firebase's page about it](https://firebase.google.com/docs/auth/web/redirect-best-practices)).
4. Create the **Firestore** database, `(default)`, in a region near India, e.g. `asia-south1`. If it is missing, the deploy tries to create one in the United States, and a database can't be moved.
5. Create the default **Storage** bucket.
6. In the Google Cloud console, under IAM, give the deploy service account these roles:

   | Role                                                               | Needed for                                                              |
   | ------------------------------------------------------------------ | ----------------------------------------------------------------------- |
   | Firebase Hosting Admin (`roles/firebasehosting.admin`)             | Hosting [1]                                                             |
   | API Keys Viewer (`roles/serviceusage.apiKeysViewer`)               | Deploys with the Firebase CLI [1]                                       |
   | Service Usage Consumer (`roles/serviceusage.serviceUsageConsumer`) | Checking that the APIs are on [1]                                       |
   | Cloud Run Viewer (`roles/run.viewer`)                              | Hosting rewrites to a function [1]                                      |
   | Cloud Functions Admin (`roles/cloudfunctions.admin`)               | The function, and letting everyone call it [2] [3]                      |
   | Service Account User (`roles/iam.serviceAccountUser`)              | Deploying a function that runs as another service account [2] [3]       |
   | Firebase Rules Admin (`roles/firebaserules.admin`)                 | The Firestore and Storage rules [4]                                     |
   | Cloud Datastore Index Admin (`roles/datastore.indexAdmin`)         | The Firestore indexes [5]                                               |
   | Cloud Storage for Firebase Viewer (`roles/firebasestorage.viewer`) | Finding the default bucket, which the Storage rules are deployed to [6] |

   [1] [Service account for the Hosting action](https://github.com/FirebaseExtended/action-hosting-deploy/blob/main/docs/service-account.md), [2] [Firebase IAM permissions](https://firebase.google.com/docs/projects/iam/permissions), [3] [Cloud Run functions roles](https://docs.cloud.google.com/functions/docs/reference/iam/roles), [4] [Firebase Rules roles](https://docs.cloud.google.com/iam/docs/roles-permissions/firebaserules), [5] [Firestore IAM](https://docs.cloud.google.com/firestore/native/docs/security/iam), [6] [Cloud Storage for Firebase roles](https://docs.cloud.google.com/iam/docs/roles-permissions/firebasestorage).

   No page gives one exact minimum for deploying a 2nd-gen function from CI. This list joins what those pages say with the calls `firebase-tools` 15.34.2 makes; it has not been tried on the live project. On every deploy the CLI also asks Google to create the Pub/Sub and Eventarc service identities, and Google's documentation names no role for that call. If the deploy stops with "Error generating the service identity", add Service Usage Admin (`roles/serviceusage.serviceUsageAdmin`).

7. Deploy the function once by hand, signed in as a project owner, so the CLI turns on the Cloud Functions, Cloud Build, Artifact Registry and Cloud Run APIs:

   ```bash
   pnpm install
   pnpm -C functions install --frozen-lockfile
   pnpm --ignore-workspace dlx firebase-tools@15.34.2 login
   pnpm run deploy:functions
   ```

   Answer its question about how many days to keep container images. Until that is set, a deploy from CI ends with an error after deploying the function.

   The function runs as the project's default compute service account (`<project number>-compute@developer.gserviceaccount.com`), which must be able to read Firestore. If it doesn't have the Editor role, give it Cloud Datastore Viewer (`roles/datastore.viewer`).

8. Add the five `VITE_FIREBASE_*` variables from the table above to the repository.

After the first deploy, submit `https://spanion.in/sitemap.xml` in Google Search Console, and check that the function's caching arrives: `curl -sI https://spanion.in/blog` should show the function's `cache-control` (`public, max-age=300, …`), not `no-cache`.

### Checking the function in the emulators

```bash
pnpm exec vite build
pnpm run build:functions
pnpm --ignore-workspace dlx firebase-tools@15.34.2 emulators:start --only hosting,functions,firestore --project demo-blog
```

On a Mac, AirPlay Receiver holds port 5000: turn it off, or change `emulators.hosting.port` in `firebase.json` while you test. The Firestore emulator needs Java 21 or newer, and the function takes `app.html` from the live site, so this needs a connection.

Checked this way on 2026-12-27: `/blog/<slug>`, `/blog`, `/blog/rss.xml` and `/sitemap.xml` answered with the function's own `Cache-Control` (`public, max-age=300, s-maxage=600`, and `public, max-age=60, s-maxage=300` for a `404` such as `/blog/x`), not Hosting's `no-cache`. `/`, `/blog/manage` and the other pages still answered `no-cache`.
