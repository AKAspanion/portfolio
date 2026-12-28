---
type: Runbook
title: Environment
description: The build-time variables (AdSense and the blog's Firebase config), the GitHub Actions variables and secret the deploy needs, and the blog's one-time console setup.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Environment

## Variables

| Name                     | Kind                              | What it is                                                                                        |
| ------------------------ | --------------------------------- | ------------------------------------------------------------------------------------------------- |
| `VITE_ADSENSE_CLIENT`    | Build-time, public                | The AdSense publisher id. Optional locally: empty means no ads ([[integrations/google-adsense]]). |
| `VITE_FIREBASE_*` (five) | Build-time, public                | The blog's Firebase web config. While any is empty, the blog says it isn't available.             |
| FIREBASE_PROJECT_ID      | GitHub Actions variable           | The Firebase project to deploy to.                                                                |
| FIREBASE_SERVICE_ACCOUNT | GitHub Actions secret             | Service-account key for the deploy.                                                               |
| APP_URL                  | GitHub Actions variable, optional | Address shown on the `production` environment.                                                    |
| `CI`                     | Set by the CI runner              | Switches Playwright to CI behaviour.                                                              |

Locally the `VITE_` variables go in `.env` (git-ignored), copied from `.env.example`. The values for CI are listed in `README.md` under CI/CD. The web config is not a secret: the security rules protect the data.

## The blog's one-time setup

The owner does this in the Firebase and Google Cloud consoles **before the blog is merged**, because the merge deploys it and a deploy without the setup fails. The steps, including the deploy account's roles and the first deploy of the function by hand, are in `README.md`, "One-time setup for the blog"; the role list has not been tried on the live project. The auth domain is the site's own ([[decisions/blog-auth-domain]]).

## Where each is read

- `VITE_ADSENSE_CLIENT`: `build/adsense.ts` (from Vite's resolved `config.env`), `src/util/ads.ts` (`import.meta.env`), typed in `env.d.ts`; passed to the e2e and deploy jobs in `.github/workflows/ci.yml` and `.github/workflows/deploy.yml`.
- `VITE_FIREBASE_*`: `src/plugins/firebase.ts`, typed in `env.d.ts`; passed to the deploy job only, so CI's own builds have no blog.
- FIREBASE_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT, APP_URL: `.github/workflows/deploy.yml`.
- `CI`: `playwright.config.ts` (retries, reporter, `forbidOnly`, server reuse).
- Vite's own `BASE_URL`, `PROD` and `SSR` are read across `src/`, for example in `src/main.ts`, `src/util/ads.ts` and `src/util/preferences.ts`.

## History

- 2026-12-28: there was one build-time variable; now also the five `VITE_FIREBASE_*` and a console setup, because of the blog. See [Personal blog](../requirements/blog.md).

## Sources

- `src/plugins/firebase.ts`
- `.env.example`
- `env.d.ts`
- `build/adsense.ts`
- `src/util/ads.ts`
- `src/main.ts`
- `src/util/preferences.ts`
- `playwright.config.ts`
- `.github/workflows/ci.yml`
- `.github/workflows/deploy.yml`
- `README.md`
- `.gitignore`
