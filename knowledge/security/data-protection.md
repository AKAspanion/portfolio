---
type: Security
title: Data protection
description: The site has no accounts and collects nothing; what it stores in the browser, the HTTP security headers Firebase sends, and how outbound links, article HTML and URL input are handled.
generated: { by: claude-opus-5-5/ga-2.15.0, at: 2026-11-02T19:13:09Z }
verified: human:ankitp@geekyants.com
---

# Data protection

## Sensitive data

- The site has no sign-in, forms or server, and sends nothing about the visitor to an endpoint of its own.
- The site's own code stores only two preferences in localStorage (`dark`, `lang`) and one sessionStorage key (`chunk-reload`) — see [[features/theme-and-language]] and [[features/not-found-and-redirects]]. The router also keeps the scroll position in the tab's history entry, so a reload returns to it.
- Third parties the browser contacts: Google Fonts (`index.html`) and, on the home and project pages, Google AdSense ([[integrations/google-adsense]]). Once AdSense loads, it sets Google's own cookies; the site has no consent banner of its own, because consent is left to Google's consent message — see [[decisions/privacy-policy-linked-from-footer]].
- The site's privacy policy is at `/privacy` ([[features/privacy-policy]]); what it says about storage and third parties has to match this page.
- Ankit's own contact email is `CONTACT_EMAIL` in `src/content.ts` (shown on the home page and in the privacy policy) and is repeated in `SECURITY.md`, and his social profiles in `social.json` and `homeHead()`'s JSON-LD — public by intent.
- The only build setting, `VITE_ADSENSE_CLIENT`, is a public publisher id, not a secret ([[operations/environment]]). The deploy credential is a GitHub Actions secret ([[quality/ci]]).

## Protections

- **Response headers.** `firebase.json` sends, on every path: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and a `Content-Security-Policy`. The CSP sets `base-uri`, `object-src`, `frame-ancestors`, `form-action` and `upgrade-insecure-requests`; it has no `script-src`, `style-src` or `connect-src`, so it does not limit where scripts load from.
- **Outbound links** that open a new tab use `rel="noopener noreferrer"` (`HoverText.vue`, `SocialLinks.vue`, `HomeView.vue`, and links in articles, set by `build/markdown.ts`).
- **Article HTML.** The only `v-html` shows the repository's own Markdown, converted at build time with raw HTML off (`build/markdown.ts`).
- **Page heads** written into HTML escape every value, and JSON-LD holds no `<` (`headHtml()` in `src/util/seo.ts`).
- **URL input.** The location hash is decoded defensively and looked up with `getElementById`, never passed to a selector API (`src/util/sections.ts`). A project slug is only matched against the known list, and the reload after a stale chunk stays on the site's origin (`src/router/index.ts`).
- **AdSense id** is checked against a pattern at build time before it is written into the page (`CLIENT_PATTERN` in `build/adsense.ts`).
- **Dependencies and code** are scanned by `pnpm audit --prod` in CI, CodeQL and Dependabot ([[quality/ci]]). Vulnerabilities are reported privately, as `SECURITY.md` says.

## History

- 2026-12-23: the site rendered no HTML from Markdown and ads ran on the home page only; now project articles are shown with `v-html` from the repository's own files and ads also run on project pages, because of the project pages. See [Project pages](../features/project-pages.md).
- 2026-11-03: the privacy policy now exists at `/privacy`, and the contact email moved from `HomeView.vue` to `CONTACT_EMAIL` in `src/content.ts`. See [Privacy policy page](../features/privacy-policy.md).

## Sources

- `firebase.json`
- `index.html`
- `SECURITY.md`
- `src/util/preferences.ts`
- `src/util/sections.ts`
- `src/util/seo.ts`
- `src/router/index.ts`
- `src/components/HoverText.vue`
- `src/components/SocialLinks.vue`
- `src/views/HomeView.vue`
- `src/views/ProjectView.vue`
- `src/content.ts`
- `build/adsense.ts`
- `build/markdown.ts`
- `.github/workflows/ci.yml`
